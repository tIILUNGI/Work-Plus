import { and, eq, isNull } from "drizzle-orm";
import { getDb, workspaces, workspaceMembers, organizations, memberships, users, invitations } from "@workpulse/database";
import { Errors } from "@workpulse/shared";
import { can, type Role } from "../policies/rbac";
import { randomBytes, createHash } from "node:crypto";

function sha256(v: string) { return createHash("sha256").update(v).digest("hex"); }

export async function listMyWorkspaces(userId: string) {
  const db = getDb();
  const rows = await db.select({ w: workspaces, m: workspaceMembers }).from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.status, "ACTIVE"), isNull(workspaces.deletedAt)));
  return rows.map((r) => ({ id: r.w.id, name: r.w.name, type: r.w.type, role: r.m.role, isDefault: r.m.isDefault, slug: r.w.slug }));
}

export async function getWorkspaceForUser(userId: string, workspaceId: string) {
  const db = getDb();
  const rows = await db.select({ w: workspaces, m: workspaceMembers }).from(workspaceMembers)
    .innerJoin(workspaces, eq(workspaceMembers.workspaceId, workspaces.id))
    .where(and(eq(workspaceMembers.userId, userId), eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.status, "ACTIVE"), isNull(workspaces.deletedAt)))
    .limit(1);
  const row = rows[0];
  if (!row) throw Errors.forbidden("No access to this workspace");
  return { workspace: row.w, membership: row.m };
}

export async function getOrganizationByWorkspace(userId: string, workspaceId: string) {
  const { workspace, membership } = await getWorkspaceForUser(userId, workspaceId);
  if (workspace.type !== "ORGANIZATION") throw Errors.badRequest("Not an organization workspace");
  const db = getDb();
  const org = (await db.select().from(organizations).where(eq(organizations.workspaceId, workspaceId)).limit(1))[0];
  if (!org) throw Errors.notFound("Organization not found");
  return { organization: org, workspace, membership };
}

export async function listMembers(userId: string, workspaceId: string) {
  const { membership } = await getWorkspaceForUser(userId, workspaceId);
  if (!can(membership.role as Role, "org:read")) throw Errors.forbidden();
  const db = getDb();
  const rows = await db.select({ m: workspaceMembers, u: users }).from(workspaceMembers)
    .innerJoin(users, eq(workspaceMembers.userId, users.id))
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.status, "ACTIVE")));
  return rows.map((r) => ({ id: r.u.id, name: r.u.name, email: r.u.email, role: r.m.role, status: r.m.status, joinedAt: r.m.joinedAt }));
}

export async function createInvitation(userId: string, workspaceId: string, input: { email: string; role: Role }) {
  const { workspace, membership } = await getWorkspaceForUser(userId, workspaceId);
  if (workspace.type !== "ORGANIZATION") throw Errors.badRequest("Invitations require an organization workspace");
  if (!can(membership.role as Role, "org:manage_members")) throw Errors.forbidden();
  if (input.role === "OWNER" && membership.role !== "OWNER") throw Errors.forbidden("Only owner can invite an owner");
  const db = getDb();
  const org = (await db.select().from(organizations).where(eq(organizations.workspaceId, workspaceId)).limit(1))[0];
  if (!org) throw Errors.notFound("Organization not found");
  const token = randomBytes(32).toString("hex");
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const [inv] = await db.insert(invitations).values({
    organizationId: org.id, workspaceId, email: input.email.toLowerCase().trim(), role: input.role,
    status: "PENDING", tokenHash, invitedByUserId: userId, expiresAt,
  }).returning();
  const devToken = process.env.NODE_ENV !== "production" ? token : undefined;
  if (devToken) console.info(`[WORKPULSE AI] Invitation token for ${input.email}: ${devToken}`);
  return { invitation: { id: inv!.id, email: inv!.email, role: inv!.role, status: inv!.status, expiresAt: inv!.expiresAt }, ...(devToken ? { devToken } : {}) };
}

export async function listInvitations(userId: string, workspaceId: string) {
  const { workspace, membership } = await getWorkspaceForUser(userId, workspaceId);
  if (workspace.type !== "ORGANIZATION") return [];
  if (!can(membership.role as Role, "org:manage_members")) throw Errors.forbidden();
  const db = getDb();
  const org = (await db.select().from(organizations).where(eq(organizations.workspaceId, workspaceId)).limit(1))[0];
  if (!org) return [];
  return db.select({ id: invitations.id, email: invitations.email, role: invitations.role, status: invitations.status, expiresAt: invitations.expiresAt, createdAt: invitations.createdAt })
    .from(invitations).where(eq(invitations.organizationId, org.id));
}
