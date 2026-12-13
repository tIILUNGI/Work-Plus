import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import {
  getDb,
  users,
  userProfiles,
  userSessions,
  userPreferences,
  workspaces,
  organizations,
  workspaceMembers,
  memberships,
  emailVerificationTokens,
  passwordResetTokens,
  invitations,
  auditLogs,
} from "@workpulse/database";
import { Errors } from "@workpulse/shared";
import type {
  PersonalRegisterInput,
  OrganizationRegisterInput,
  LoginInput,
} from "@workpulse/shared";

const SESSION_TTL_DAYS = Number(process.env.AUTH_SESSION_TTL_DAYS ?? 30);
const APP_NAME = process.env.APP_NAME ?? "WORKPULSE AI";

function sha256(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function makeToken(bytes = 32) {
  return randomBytes(bytes).toString("hex");
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}
async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  emailVerifiedAt: Date | null;
};

function toPublicUser(u: typeof users.$inferSelect): PublicUser {
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    avatarUrl: u.avatarUrl,
    emailVerifiedAt: u.emailVerifiedAt,
  };
}

type Db = ReturnType<typeof getDb>;

async function logAudit(db: Db, entry: {
  workspaceId?: string | null;
  organizationId?: string | null;
  actorUserId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  await db.insert(auditLogs).values({
    workspaceId: entry.workspaceId ?? null,
    organizationId: entry.organizationId ?? null,
    actorUserId: entry.actorUserId ?? null,
    action: entry.action,
    resourceType: entry.resourceType,
    resourceId: entry.resourceId ?? null,
    metadata: entry.metadata ?? {},
    ipAddress: entry.ipAddress ?? null,
    userAgent: entry.userAgent ?? null,
  });
}

export async function createSession(db: Db, params: {
  userId: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}) {
  const token = makeToken(32);
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);
  await db.insert(userSessions).values({
    userId: params.userId,
    tokenHash,
    expiresAt,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent ?? null,
  });
  return { token, expiresAt };
}

export async function getSessionUser(sessionToken: string) {
  const db = getDb();
  const tokenHash = sha256(sessionToken);
  const now = new Date();
  const rows = await db
    .select({ session: userSessions, user: users })
    .from(userSessions)
    .innerJoin(users, eq(userSessions.userId, users.id))
    .where(
      and(
        eq(userSessions.tokenHash, tokenHash),
        isNull(userSessions.revokedAt),
        gt(userSessions.expiresAt, now),
        isNull(users.deletedAt),
        eq(users.isActive, true),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  // best-effort touch
  await db
    .update(userSessions)
    .set({ lastSeenAt: now })
    .where(eq(userSessions.id, row.session.id));

  return { session: row.session, user: toPublicUser(row.user) };
}

export async function revokeSession(sessionToken: string) {
  const db = getDb();
  const tokenHash = sha256(sessionToken);
  await db
    .update(userSessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(userSessions.tokenHash, tokenHash), isNull(userSessions.revokedAt)));
}

async function createPersonalWorkspace(db: Db, userId: string, name: string) {
  const base = slugify(`${name}-personal`) || "personal";
  const slug = `${base}-${randomBytes(3).toString("hex")}`;
  const [ws] = await db
    .insert(workspaces)
    .values({
      type: "PERSONAL",
      name: `${name}'s Workspace`,
      slug,
      ownerUserId: userId,
      personalUserId: userId,
    })
    .returning();
  if (!ws) throw Errors.internal("Failed to create workspace");
  await db.insert(workspaceMembers).values({
    workspaceId: ws.id,
    userId,
    role: "OWNER",
    status: "ACTIVE",
    isDefault: true,
  });
  return ws;
}

async function createEmailVerification(db: Db, userId: string) {
  const token = makeToken(32);
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await db.insert(emailVerificationTokens).values({ userId, tokenHash, expiresAt });
  return { token, expiresAt };
}

export async function registerPersonal(input: PersonalRegisterInput, meta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const db = getDb();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing[0]) throw Errors.conflict("An account with this email already exists");

  const passwordHash = await hashPassword(input.password);
  const [user] = await db
    .insert(users)
    .values({ email: input.email, name: input.name, passwordHash })
    .returning();
  if (!user) throw Errors.internal("Failed to create user");

  await db.insert(userProfiles).values({ userId: user.id });
  await db.insert(userPreferences).values({ userId: user.id });
  const ws = await createPersonalWorkspace(db, user.id, user.name);
  const verification = await createEmailVerification(db, user.id);
  const session = await createSession(db, { userId: user.id, ipAddress: meta?.ipAddress, userAgent: meta?.userAgent });

  await logAudit(db, {
    workspaceId: ws.id,
    actorUserId: user.id,
    action: "auth.register.personal",
    resourceType: "user",
    resourceId: user.id,
    metadata: { email: user.email },
    ipAddress: meta?.ipAddress,
    userAgent: meta?.userAgent,
  });

  // Dev-safe delivery: do not expose token in API response except in non-production.
  const devVerificationToken = process.env.NODE_ENV !== "production" ? verification.token : undefined;
  if (devVerificationToken) {
    console.info(`[${APP_NAME}] Email verification token for ${user.email}: ${devVerificationToken}`);
  }

  return {
    user: toPublicUser(user),
    workspace: { id: ws.id, name: ws.name, type: ws.type },
    session,
    verificationRequired: true,
    ...(devVerificationToken ? { devVerificationToken } : {}),
  };
}

export async function registerOrganization(input: OrganizationRegisterInput, meta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const db = getDb();
  const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, input.email)).limit(1);
  if (existing[0]) throw Errors.conflict("An account with this email already exists");

  const passwordHash = await hashPassword(input.password);
  const [user] = await db
    .insert(users)
    .values({ email: input.email, name: input.name, passwordHash })
    .returning();
  if (!user) throw Errors.internal("Failed to create user");

  await db.insert(userProfiles).values({ userId: user.id });
  await db.insert(userPreferences).values({ userId: user.id });

  const base = slugify(input.organizationSlug ?? input.organizationName) || "org";
  const wsSlug = `${base}-${randomBytes(3).toString("hex")}`;
  const [ws] = await db
    .insert(workspaces)
    .values({
      type: "ORGANIZATION",
      name: input.organizationName,
      slug: wsSlug,
      ownerUserId: user.id,
    })
    .returning();
  if (!ws) throw Errors.internal("Failed to create organization workspace");

  const [org] = await db
    .insert(organizations)
    .values({ workspaceId: ws.id, name: input.organizationName })
    .returning();
  if (!org) throw Errors.internal("Failed to create organization");

  await db.insert(workspaceMembers).values({
    workspaceId: ws.id,
    userId: user.id,
    role: "OWNER",
    status: "ACTIVE",
    isDefault: true,
  });
  await db.insert(memberships).values({
    organizationId: org.id,
    userId: user.id,
    role: "OWNER",
    status: "ACTIVE",
  });

  // also create a personal workspace for the owner (supports both contexts)
  await createPersonalWorkspace(db, user.id, user.name);

  const verification = await createEmailVerification(db, user.id);
  const session = await createSession(db, { userId: user.id, ipAddress: meta?.ipAddress, userAgent: meta?.userAgent });

  await logAudit(db, {
    workspaceId: ws.id,
    organizationId: org.id,
    actorUserId: user.id,
    action: "auth.register.organization",
    resourceType: "organization",
    resourceId: org.id,
    metadata: { email: user.email, organizationName: org.name },
    ipAddress: meta?.ipAddress,
    userAgent: meta?.userAgent,
  });

  const devVerificationToken = process.env.NODE_ENV !== "production" ? verification.token : undefined;
  if (devVerificationToken) {
    console.info(`[${APP_NAME}] Email verification token for ${user.email}: ${devVerificationToken}`);
  }

  return {
    user: toPublicUser(user),
    organization: { id: org.id, name: org.name },
    workspace: { id: ws.id, name: ws.name, type: ws.type },
    session,
    verificationRequired: true,
    ...(devVerificationToken ? { devVerificationToken } : {}),
  };
}

export async function login(input: LoginInput, meta?: { ipAddress?: string | null; userAgent?: string | null }) {
  const db = getDb();
  const found = await db.select().from(users).where(eq(users.email, input.email)).limit(1);
  const user = found[0];
  // Avoid user enumeration: same error.
  if (!user || user.deletedAt || !user.isActive) throw Errors.unauthorized("Invalid email or password");
  const okPw = await verifyPassword(input.password, user.passwordHash);
  if (!okPw) throw Errors.unauthorized("Invalid email or password");

  const session = await createSession(db, { userId: user.id, ipAddress: meta?.ipAddress, userAgent: meta?.userAgent });
  await logAudit(db, {
    actorUserId: user.id,
    action: "auth.login",
    resourceType: "user",
    resourceId: user.id,
    ipAddress: meta?.ipAddress,
    userAgent: meta?.userAgent,
  });

  return { user: toPublicUser(user), session };
}

export async function getMe(userId: string) {
  const db = getDb();
  const found = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const user = found[0];
  if (!user || user.deletedAt || !user.isActive) throw Errors.unauthorized();
  const wsRows = await db
    .select({ workspace: workspaces, membership: workspaceMembers })
    .from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "ACTIVE"), isNull(workspaces.deletedAt)));
  return {
    user: toPublicUser(user),
    workspaces: wsRows.map((r) => ({
      id: r.workspace.id,
      name: r.workspace.name,
      type: r.workspace.type,
      role: r.membership.role,
      isDefault: r.membership.isDefault,
    })),
  };
}

export async function verifyEmail(token: string) {
  const db = getDb();
  const tokenHash = sha256(token);
  const now = new Date();
  const rows = await db
    .select()
    .from(emailVerificationTokens)
    .where(and(eq(emailVerificationTokens.tokenHash, tokenHash), isNull(emailVerificationTokens.usedAt), gt(emailVerificationTokens.expiresAt, now)))
    .limit(1);
  const row = rows[0];
  if (!row) throw Errors.badRequest("Invalid or expired verification token");
  await db.update(users).set({ emailVerifiedAt: now, updatedAt: now }).where(eq(users.id, row.userId));
  await db.update(emailVerificationTokens).set({ usedAt: now }).where(eq(emailVerificationTokens.id, row.id));
  return { verified: true };
}

export async function requestPasswordReset(email: string) {
  const db = getDb();
  const found = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const user = found[0];
  // Always return success to avoid enumeration.
  if (!user) return { requested: true };
  const token = makeToken(32);
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
  await db.insert(passwordResetTokens).values({ userId: user.id, tokenHash, expiresAt });
  if (process.env.NODE_ENV !== "production") {
    console.info(`[${APP_NAME}] Password reset token for ${user.email}: ${token}`);
  }
  return { requested: true, ...(process.env.NODE_ENV !== "production" ? { devResetToken: token } : {}) };
}

export async function resetPassword(token: string, newPassword: string) {
  const db = getDb();
  const tokenHash = sha256(token);
  const now = new Date();
  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(and(eq(passwordResetTokens.tokenHash, tokenHash), isNull(passwordResetTokens.usedAt), gt(passwordResetTokens.expiresAt, now)))
    .limit(1);
  const row = rows[0];
  if (!row) throw Errors.badRequest("Invalid or expired reset token");
  const passwordHash = await hashPassword(newPassword);
  await db.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, row.userId));
  await db.update(passwordResetTokens).set({ usedAt: now }).where(eq(passwordResetTokens.id, row.id));
  // Revoke all sessions for safety
  await db.update(userSessions).set({ revokedAt: now }).where(and(eq(userSessions.userId, row.userId), isNull(userSessions.revokedAt)));
  return { reset: true };
}

export async function acceptInvitation(token: string, params: { name?: string; password?: string }) {
  const db = getDb();
  const tokenHash = sha256(token);
  const now = new Date();
  const rows = await db.select().from(invitations).where(and(eq(invitations.tokenHash, tokenHash), eq(invitations.status, "PENDING"), gt(invitations.expiresAt, now))).limit(1);
  const inv = rows[0];
  if (!inv) throw Errors.badRequest("Invalid or expired invitation");

  let user = (await db.select().from(users).where(eq(users.email, inv.email)).limit(1))[0];
  if (!user) {
    if (!params.password || !params.name) throw Errors.badRequest("Name and password are required to accept invitation for a new account");
    const passwordHash = await hashPassword(params.password);
    const [created] = await db.insert(users).values({ email: inv.email, name: params.name, passwordHash, emailVerifiedAt: now }).returning();
    if (!created) throw Errors.internal("Failed to create user");
    user = created;
    await db.insert(userProfiles).values({ userId: user.id });
    await db.insert(userPreferences).values({ userId: user.id });
    await createPersonalWorkspace(db, user.id, user.name);
  }

  // membership + workspace member (idempotent-ish by unique indexes; let conflict surface as handled by DB in real run)
  await db.insert(workspaceMembers).values({ workspaceId: inv.workspaceId, userId: user.id, role: inv.role, status: "ACTIVE" }).onConflictDoNothing();
  await db.insert(memberships).values({ organizationId: inv.organizationId, userId: user.id, role: inv.role, status: "ACTIVE" }).onConflictDoNothing();
  await db.update(invitations).set({ status: "ACCEPTED", acceptedAt: now }).where(eq(invitations.id, inv.id));

  await logAudit(db, {
    workspaceId: inv.workspaceId,
    organizationId: inv.organizationId,
    actorUserId: user.id,
    action: "auth.invitation.accepted",
    resourceType: "invitation",
    resourceId: inv.id,
    metadata: { email: inv.email, role: inv.role },
  });

  const session = await createSession(db, { userId: user.id });
  return { user: toPublicUser(user), session, accepted: true };
}
