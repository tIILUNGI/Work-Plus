import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { createDb } from "../client";
import {
  users, userProfiles, userPreferences, workspaces, organizations, workspaceMembers, memberships,
  projects, projectMembers, taskStatuses, taskTransitions, tasks, taskAssignees, taskComments, taskActivityLogs, notifications,
} from "../schema";

function sha256(v: string) { return createHash("sha256").update(v).digest("hex"); }
function slug(s: string) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); }

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não definido. Configure .env antes de correr o seed.");
  const db = createDb(url);

  const demoEmail = "owner@workplus.demo";
  const existing = (await db.select().from(users).where(eq(users.email, demoEmail)).limit(1))[0];
  if (existing) {
    console.log("Seed demo já existe. Nenhuma alteração feita.");
    console.log("Credenciais demo:");
    console.log("  Owner:   owner@workplus.demo   / Demo@12345");
    console.log("  Gestor:  gestor@workplus.demo  / Demo@12345");
    console.log("  Membro:  membro@workplus.demo  / Demo@12345");
    console.log("  Pessoal: pessoal@workplus.demo / Demo@12345");
    return;
  }

  const passwordHash = await bcrypt.hash("Demo@12345", 12);
  const now = new Date();

  const mkUser = async (name: string, email: string) => {
    const [u] = await db.insert(users).values({ name, email, passwordHash, emailVerifiedAt: now }).returning();
    await db.insert(userProfiles).values({ userId: u!.id });
    await db.insert(userPreferences).values({ userId: u!.id });
    return u!;
  };

  const owner = await mkUser("Ana Owner", "owner@workplus.demo");
  const manager = await mkUser("Carlos Gestor", "gestor@workplus.demo");
  const member = await mkUser("Marta Membro", "membro@workplus.demo");
  const personal = await mkUser("João Pessoal", "pessoal@workplus.demo");

  // Personal workspace for personal user
  const [pws] = await db.insert(workspaces).values({ type: "PERSONAL", name: "Workspace de João", slug: `pessoal-${randomBytes(3).toString("hex")}`, ownerUserId: personal.id, personalUserId: personal.id }).returning();
  await db.insert(workspaceMembers).values({ workspaceId: pws!.id, userId: personal.id, role: "OWNER", status: "ACTIVE", isDefault: true });

  // Organization workspace
  const [ows] = await db.insert(workspaces).values({ type: "ORGANIZATION", name: "WORK+ Demo", slug: `workplus-demo-${randomBytes(3).toString("hex")}`, ownerUserId: owner.id }).returning();
  const [org] = await db.insert(organizations).values({ workspaceId: ows!.id, name: "WORK+ Demo" }).returning();
  for (const [u, role] of [[owner,"OWNER"],[manager,"MANAGER"],[member,"MEMBER"]] as const) {
    await db.insert(workspaceMembers).values({ workspaceId: ows!.id, userId: (u as any).id, role: role as any, status: "ACTIVE", isDefault: role === "OWNER" });
    await db.insert(memberships).values({ organizationId: org!.id, userId: (u as any).id, role: role as any, status: "ACTIVE" });
  }
  // also give org users personal workspaces
  for (const u of [owner, manager, member]) {
    const [ws] = await db.insert(workspaces).values({ type: "PERSONAL", name: `Workspace de ${u.name.split(" ")[0]}`, slug: `${slug(u.name)}-${randomBytes(3).toString("hex")}`, ownerUserId: u.id, personalUserId: u.id }).returning();
    await db.insert(workspaceMembers).values({ workspaceId: ws!.id, userId: u.id, role: "OWNER", status: "ACTIVE", isDefault: false });
  }

  const defaultStatuses = [
    { name: "Backlog", key: "BACKLOG", color: "#6b7280", sortOrder: 0, isFinal: false },
    { name: "A Fazer", key: "TODO", color: "#3b82f6", sortOrder: 1, isFinal: false },
    { name: "Em Progresso", key: "IN_PROGRESS", color: "#f59e0b", sortOrder: 2, isFinal: false },
    { name: "Em Revisão", key: "IN_REVIEW", color: "#8b5cf6", sortOrder: 3, isFinal: false },
    { name: "Concluído", key: "DONE", color: "#10b981", sortOrder: 4, isFinal: true },
  ];

  async function seedProject(name: string, type: "PERSONAL"|"SHARED", ownerId: string, workspaceId: string, orgId: string | null) {
    const [p] = await db.insert(projects).values({ workspaceId, organizationId: orgId, name, description: `Projeto demo: ${name}`, type, visibility: type === "PERSONAL" ? "PRIVATE" : "INTERNAL", ownerUserId: ownerId, priority: "HIGH" }).returning();
    await db.insert(projectMembers).values({ projectId: p!.id, userId: ownerId, role: "OWNER" });
    if (type === "SHARED") {
      await db.insert(projectMembers).values({ projectId: p!.id, userId: manager.id, role: "MANAGER" }).onConflictDoNothing();
      await db.insert(projectMembers).values({ projectId: p!.id, userId: member.id, role: "MEMBER" }).onConflictDoNothing();
    }
    const sts = await db.insert(taskStatuses).values(defaultStatuses.map(s => ({ projectId: p!.id, ...s }))).returning();
    const byKey = new Map(sts.map(s => [s.key, s]));
    const pairs = [["BACKLOG","TODO"],["TODO","IN_PROGRESS"],["IN_PROGRESS","IN_REVIEW"],["IN_REVIEW","DONE"],["IN_REVIEW","IN_PROGRESS"]];
    await db.insert(taskTransitions).values(pairs.map(([a,b]) => ({ projectId: p!.id, fromStatusId: byKey.get(a!)!.id, toStatusId: byKey.get(b!)!.id })));
    return { project: p!, byKey };
  }

  const shared = await seedProject("Lançamento WORK+", "SHARED", owner.id, ows!.id, org!.id);
  const personalProj = await seedProject("Plano Pessoal", "PERSONAL", personal.id, pws!.id, null);

  const mkTask = async (proj: any, title: string, statusKey: string, assigneeId: string | null, creatorId: string, dueDate: string | null, priority: "LOW"|"MEDIUM"|"HIGH"|"URGENT"="MEDIUM") => {
    const st = proj.byKey.get(statusKey);
    const [t] = await db.insert(tasks).values({ workspaceId: proj.project.workspaceId, organizationId: proj.project.organizationId, projectId: proj.project.id, statusId: st.id, statusKey, title, description: `Tarefa demo: ${title}`, priority, creatorUserId: creatorId, assigneeUserId: assigneeId, dueDate, completedAt: statusKey === "DONE" ? now : null }).returning();
    if (assigneeId) await db.insert(taskAssignees).values({ taskId: t!.id, userId: assigneeId, assignedByUserId: creatorId });
    await db.insert(taskActivityLogs).values({ taskId: t!.id, actorUserId: creatorId, action: "task.created", metadata: JSON.stringify({ seed: true }) });
    return t!;
  };

  const t1 = await mkTask(shared, "Configurar ambiente e BD", "DONE", manager.id, owner.id, "2026-12-10");
  const t2 = await mkTask(shared, "Desenhar fluxo de onboarding", "IN_PROGRESS", member.id, manager.id, "2026-12-20", "HIGH");
  const t3 = await mkTask(shared, "Implementar Kanban com drag & drop", "IN_REVIEW", manager.id, owner.id, "2026-12-18", "HIGH");
  const t4 = await mkTask(shared, "Preparar relatório semanal", "TODO", null, owner.id, "2026-12-25", "MEDIUM");
  const t5 = await mkTask(shared, "Corrigir bug de permissões", "TODO", member.id, manager.id, "2026-12-01", "URGENT"); // overdue
  await mkTask(personalProj, "Organizar objetivos da semana", "IN_PROGRESS", personal.id, personal.id, "2026-12-14", "MEDIUM");
  await mkTask(personalProj, "Rever tarefas pessoais", "TODO", personal.id, personal.id, null, "LOW");

  await db.insert(taskComments).values({ taskId: t2.id, authorUserId: manager.id, body: "Por favor atualiza o estado quando concluíres o primeiro rascunho." });
  await db.insert(taskComments).values({ taskId: t5.id, authorUserId: owner.id, body: "Esta tarefa está atrasada — priorizar." });
  await db.insert(notifications).values({ workspaceId: ows!.id, organizationId: org!.id, userId: member.id, type: "task.assigned", title: "Tarefa atribuída", body: "Foi-lhe atribuída: Corrigir bug de permissões", data: { taskId: t5.id, projectId: shared.project.id } });

  console.log("Seed demo criado com sucesso.");
  console.log("Credenciais demo:");
  console.log("  Owner:   owner@workplus.demo   / Demo@12345");
  console.log("  Gestor:  gestor@workplus.demo  / Demo@12345");
  console.log("  Membro:  membro@workplus.demo  / Demo@12345");
  console.log("  Pessoal: pessoal@workplus.demo / Demo@12345");
}

main().catch((e) => { console.error(e); process.exit(1); });
