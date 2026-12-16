// DEMO MODE (localStorage) — apenas para demonstração sem BD/API.
// NÃO é a base de dados principal do produto. Quando a API real estiver disponível, ela será usada.
type Any = any;
const KEY = "workplus_demo_v1";

function uid() { return (crypto as any).randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); }
function now() { return new Date().toISOString(); }
function today() { return new Date().toISOString().slice(0,10); }

const defaultStatuses = (projectId: string) => [
  { id: uid(), projectId, name: "Atribuído", key: "ASSIGNED", color: "#06b6d4", sortOrder: 0, isFinal: false },
  { id: uid(), projectId, name: "Aberto", key: "TODO", color: "#3b82f6", sortOrder: 1, isFinal: false },
  { id: uid(), projectId, name: "Em andamento", key: "IN_PROGRESS", color: "#f59e0b", sortOrder: 2, isFinal: false },
  { id: uid(), projectId, name: "Concluído", key: "DONE", color: "#10b981", sortOrder: 3, isFinal: true },
  { id: uid(), projectId, name: "Arquivado", key: "ARCHIVED", color: "#64748b", sortOrder: 4, isFinal: true },
];

function seed() {
  const ownerId = uid(), managerId = uid(), memberId = uid();
  const wsId = uid(), orgId = uid();
  const p1 = uid(), p2 = uid();
  const productDept = uid(), designDept = uid(), engineeringDept = uid();
  const s1 = defaultStatuses(p1), s2 = defaultStatuses(p2);
  const t = (projectId: string, ws: string, org: string|null, title: string, statusKey: string, assigneeUserId: string|null, priority: string, dueDate: string|null) => ({
    id: uid(), workspaceId: ws, organizationId: org, projectId, statusKey, title, description: "", priority,
    creatorUserId: ownerId, assigneeUserId, startDate: null, dueDate, completedAt: statusKey==="DONE"?now():null, createdAt: now(), updatedAt: now(), isOverdue: !!dueDate && dueDate < today() && statusKey!=="DONE"
  });
  return {
    currentUserId: null,
    users: [
      { id: ownerId, name: "Ana Owner", email: "owner@workplus.demo", avatarUrl: null, emailVerifiedAt: now(), password: "Demo@12345" },
      { id: managerId, name: "Carlos Gestor", email: "gestor@workplus.demo", avatarUrl: null, emailVerifiedAt: now(), password: "Demo@12345" },
      { id: memberId, name: "Marta Membro", email: "membro@workplus.demo", avatarUrl: null, emailVerifiedAt: now(), password: "Demo@12345" },
    ],
    workspaces: [{ id: wsId, name: "WORK+ Studio", type: "ORGANIZATION", role: "OWNER", isDefault: true, slug: "workplus-demo" }],
    organizations: [{ id: orgId, workspaceId: wsId, name: "WORK+ Studio" }],
    companyProfiles: [{
      workspaceId: wsId,
      legalName: "WORK+ Studio, Lda.",
      taxId: "PT 509 123 456",
      sector: "Tecnologia e produto",
      size: "11-50",
      website: "",
      phone: "+351 210 000 000",
      address: "Rua da Inovação 12",
      city: "Lisboa",
      country: "Portugal",
      description: "Estúdio de produto e engenharia que constrói ferramentas de trabalho para equipas distribuídas.",
      configured: true,
      createdAt: now(),
      updatedAt: now(),
    }],
    departments: [
      { id: productDept, workspaceId: wsId, name: "Produto", description: "Estratégia, roadmap e descoberta de produto.", headUserId: managerId, color: "#2f6bff", createdAt: now() },
      { id: designDept, workspaceId: wsId, name: "Design", description: "Experiência, interface e investigação com utilizadores.", headUserId: memberId, color: "#8b5cf6", createdAt: now() },
      { id: engineeringDept, workspaceId: wsId, name: "Engenharia", description: "Plataforma, aplicações e infraestrutura.", headUserId: ownerId, color: "#10b981", createdAt: now() },
    ],
    memberships: [
      { workspaceId: wsId, userId: ownerId, role: "OWNER", name:"Ana Owner", email:"owner@workplus.demo", status:"ACTIVE", jobTitle: "CEO & Fundadora", departmentId: engineeringDept, phone: "+351 912 000 001", location: "Lisboa, PT", startDate: "2023-02-01", managerUserId: null, employmentType: "FULL_TIME", notes: "" },
      { workspaceId: wsId, userId: managerId, role: "MANAGER", name:"Carlos Gestor", email:"gestor@workplus.demo", status:"ACTIVE", jobTitle: "Head of Product", departmentId: productDept, phone: "+351 912 000 002", location: "Lisboa, PT", startDate: "2023-05-15", managerUserId: ownerId, employmentType: "FULL_TIME", notes: "" },
      { workspaceId: wsId, userId: memberId, role: "MEMBER", name:"Marta Membro", email:"membro@workplus.demo", status:"ACTIVE", jobTitle: "Product Designer", departmentId: designDept, phone: "+351 912 000 003", location: "Porto, PT", startDate: "2024-01-08", managerUserId: managerId, employmentType: "FULL_TIME", notes: "" },
    ],
    announcements: [
      { id: uid(), workspaceId: wsId, title: "Nova política de trabalho híbrido", body: "A partir do próximo mês, passamos a ter três dias de presença no escritório e dois dias remotos. As equipas podem ajustar os dias dentro do departamento, desde que exista cobertura mínima.", authorUserId: ownerId, audience: "ALL", pinned: true, createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
      { id: uid(), workspaceId: wsId, title: "Revisão trimestral de objetivos", body: "As chefias de departamento devem atualizar os objetivos do trimestre até sexta-feira. A revisão conjunta será na próxima segunda às 10:00.", authorUserId: managerId, audience: productDept, pinned: false, createdAt: new Date(Date.now() - 86400000).toISOString() },
    ],
    announcementComments: [],
    projects: [
      { id: p1, workspaceId: wsId, organizationId: orgId, name: "Lançamento WORK+", description: "Projeto partilhado da equipa de produto.", type: "SHARED", visibility:"INTERNAL", status:"ACTIVE", priority:"HIGH", ownerUserId: ownerId, dueDate: null },
      { id: p2, workspaceId: wsId, organizationId: orgId, name: "Plano Pessoal", description: "Organização pessoal de prioridades.", type: "PERSONAL", visibility:"PRIVATE", status:"ACTIVE", priority:"MEDIUM", ownerUserId: ownerId, dueDate: null },
    ],
    statuses: [...s1, ...s2],
    tasks: [
      t(p1,wsId,orgId,"Configurar ambiente","DONE",managerId,"MEDIUM","2026-12-10"),
      t(p1,wsId,orgId,"Desenhar onboarding","IN_PROGRESS",memberId,"HIGH","2026-12-20"),
      t(p1,wsId,orgId,"Implementar Kanban","IN_REVIEW",managerId,"HIGH","2026-12-18"),
      t(p1,wsId,orgId,"Preparar relatório semanal","TODO",null,"MEDIUM","2026-12-25"),
      t(p1,wsId,orgId,"Corrigir bug de permissões","TODO",memberId,"URGENT","2026-12-01"),
      t(p2,wsId,orgId,"Organizar objetivos da semana","IN_PROGRESS",ownerId,"MEDIUM","2026-12-14"),
    ],
    notifications: [
      { id: uid(), userId: ownerId, type:"task.assigned", title:"Bem-vindo ao WORK+", body:"A sua conta está pronta. Configure a empresa e convide a equipa para começar.", data:{}, readAt:null, createdAt: now() }
    ],
    invitations: [],
    chats: [
      { id: uid(), workspaceId: wsId, type: "general", name: "Geral", departmentId: null, memberIds: [ownerId, managerId, memberId], createdAt: now(), updatedAt: now() },
      { id: uid(), workspaceId: wsId, type: "department", name: "Produto", departmentId: null, memberIds: [ownerId, managerId], createdAt: now(), updatedAt: now() },
      { id: uid(), workspaceId: wsId, type: "department", name: "Engenharia", departmentId: null, memberIds: [memberId], createdAt: now(), updatedAt: now() },
      { id: uid(), workspaceId: wsId, type: "department", name: "Operações", departmentId: null, memberIds: [ownerId], createdAt: now(), updatedAt: now() },
    ],
    chatMessages: [],
  };
}

/**
 * Mantém instalações existentes compatíveis com o modelo de dados atual
 * (empresa, departamentos, comunicação e perfis de funcionário).
 */
function upgrade(db: Any) {
  let changed = false;
  for (const key of ["companyProfiles", "departments", "announcements", "announcementComments", "invitations", "chats", "chatMessages", "notes", "meetings"]) {
    if (!Array.isArray(db[key])) { db[key] = []; changed = true; }
  }
  if (!Array.isArray(db.notifications)) { db.notifications = []; changed = true; }

  for (const ws of db.workspaces ?? []) {
    if (ws.type !== "ORGANIZATION") continue;
    if (!db.companyProfiles.some((p: Any) => p.workspaceId === ws.id)) {
      db.companyProfiles.push({
        workspaceId: ws.id,
        legalName: db.organizations?.find((o: Any) => o.workspaceId === ws.id)?.name ?? ws.name,
        taxId: "", sector: "", size: "", website: "", phone: "", address: "", city: "", country: "", description: "",
        configured: false,
        createdAt: now(),
        updatedAt: now(),
      });
      changed = true;
    }
  }

  const seeded = db.workspaces?.find((w: Any) => w.slug === "workplus-demo");
  if (seeded && seeded.name === "WORK+ Demo") {
    seeded.name = "WORK+ Studio";
    const org = db.organizations?.find((o: Any) => o.workspaceId === seeded.id);
    if (org) org.name = "WORK+ Studio";
    changed = true;
  }


  // Garante chats base (geral + por departamento) para cada workspace de empresa.
  for (const ws of db.workspaces ?? []) {
    if (ws.type !== "ORGANIZATION") continue;
    const wsMembers = (db.memberships ?? []).filter((m: Any) => m.workspaceId === ws.id);
    const memberIds = wsMembers.map((m: Any) => m.userId);
    if (!db.chats.some((c: Any) => c.workspaceId === ws.id && c.type === "general")) {
      db.chats.push({ id: uid(), workspaceId: ws.id, type: "general", name: "Geral", departmentId: null, memberIds, createdAt: now(), updatedAt: now() });
      changed = true;
    } else {
      const g = db.chats.find((c: Any) => c.workspaceId === ws.id && c.type === "general");
      if (g && (!Array.isArray(g.memberIds) || g.memberIds.length === 0)) { g.memberIds = memberIds; changed = true; }
    }
    for (const dep of (db.departments ?? []).filter((d: Any) => d.workspaceId === ws.id)) {
      const existing = db.chats.find((c: Any) => c.workspaceId === ws.id && c.type === "department" && (c.departmentId === dep.id || c.name === dep.name));
      if (!existing) {
        const depMemberIds = wsMembers.filter((m: Any) => m.departmentId === dep.id).map((m: Any) => m.userId);
        const ids = depMemberIds.length ? depMemberIds : (dep.headUserId ? [dep.headUserId] : memberIds);
        db.chats.push({ id: uid(), workspaceId: ws.id, type: "department", name: dep.name, departmentId: dep.id, memberIds: ids, createdAt: now(), updatedAt: now() });
        changed = true;
      } else {
        if (!existing.departmentId) { existing.departmentId = dep.id; changed = true; }
        if (existing.name !== dep.name) { existing.name = dep.name; changed = true; }
      }
    }
  }
  // Dados iniciais ricos para o espaço de demonstração (empresa, equipas e comunicados).
  if (seeded && !db.departments.some((d: Any) => d.workspaceId === seeded.id)) {
    const owner = db.memberships.find((m: Any) => m.workspaceId === seeded.id && m.role === "OWNER");
    const manager = db.memberships.find((m: Any) => m.workspaceId === seeded.id && m.role === "MANAGER");
    const member = db.memberships.find((m: Any) => m.workspaceId === seeded.id && m.role === "MEMBER");
    const productDept = uid(), designDept = uid(), engineeringDept = uid();
    db.departments.push(
      { id: productDept, workspaceId: seeded.id, name: "Produto", description: "Estratégia, roadmap e descoberta de produto.", headUserId: manager?.userId ?? null, color: "#2f6bff", createdAt: now() },
      { id: designDept, workspaceId: seeded.id, name: "Design", description: "Experiência, interface e investigação com utilizadores.", headUserId: member?.userId ?? null, color: "#8b5cf6", createdAt: now() },
      { id: engineeringDept, workspaceId: seeded.id, name: "Engenharia", description: "Plataforma, aplicações e infraestrutura.", headUserId: owner?.userId ?? null, color: "#10b981", createdAt: now() },
    );
    if (owner) { owner.jobTitle = owner.jobTitle || "CEO & Fundadora"; owner.departmentId = engineeringDept; owner.phone = owner.phone || "+351 912 000 001"; owner.location = owner.location || "Lisboa, PT"; owner.startDate = owner.startDate || "2023-02-01"; }
    if (manager) { manager.jobTitle = manager.jobTitle || "Head of Product"; manager.departmentId = productDept; manager.phone = manager.phone || "+351 912 000 002"; manager.location = manager.location || "Lisboa, PT"; manager.managerUserId = owner?.userId ?? null; manager.startDate = manager.startDate || "2023-05-15"; }
    if (member) { member.jobTitle = member.jobTitle || "Product Designer"; member.departmentId = designDept; member.phone = member.phone || "+351 912 000 003"; member.location = member.location || "Porto, PT"; member.managerUserId = manager?.userId ?? null; member.startDate = member.startDate || "2024-01-08"; }
    const profile = db.companyProfiles.find((p: Any) => p.workspaceId === seeded.id);
    if (profile) {
      profile.legalName = profile.legalName || "WORK+ Studio, Lda.";
      profile.taxId = profile.taxId || "PT 509 123 456";
      profile.sector = profile.sector || "Tecnologia e produto";
      profile.size = profile.size || "11-50";
      profile.website = profile.website === "https://workplus.app" ? "" : (profile.website || "");
      profile.phone = profile.phone || "+351 210 000 000";
      profile.address = profile.address || "Rua da Inovação 12";
      profile.city = profile.city || "Lisboa";
      profile.country = profile.country || "Portugal";
      profile.countryCode = profile.countryCode || (profile.country === "Portugal" ? "PT" : "");
      profile.state = profile.state || (profile.country === "Portugal" ? "Lisboa" : "");
      profile.language = profile.language || "pt";
      profile.description = profile.description || "Estúdio de produto e engenharia que constrói ferramentas de trabalho para equipas distribuídas.";
      profile.configured = true;
    }
    if (!db.announcements.some((a: Any) => a.workspaceId === seeded.id)) {
      db.announcements.push(
        { id: uid(), workspaceId: seeded.id, title: "Nova política de trabalho híbrido", body: "A partir do próximo mês, passamos a ter três dias de presença no escritório e dois dias remotos. As equipas podem ajustar os dias dentro do departamento, desde que exista cobertura mínima.", authorUserId: owner?.userId ?? "", audience: "ALL", pinned: true, createdAt: new Date(Date.now() - 86400000 * 2).toISOString() },
        { id: uid(), workspaceId: seeded.id, title: "Revisão trimestral de objetivos", body: "As chefias de departamento devem atualizar os objetivos do trimestre até sexta-feira. A revisão conjunta será na próxima segunda às 10:00.", authorUserId: manager?.userId ?? owner?.userId ?? "", audience: productDept, pinned: false, createdAt: new Date(Date.now() - 86400000).toISOString() },
      );
    }
    changed = true;
  }

  for (const m of db.memberships ?? []) {
    for (const [key, value] of [["jobTitle", ""], ["departmentId", null], ["phone", ""], ["location", ""], ["startDate", null], ["managerUserId", null], ["employmentType", "FULL_TIME"], ["notes", ""]] as const) {
      if (m[key as string] === undefined) { m[key as string] = value; changed = true; }
    }
  }

  const demoNotif = db.notifications?.find((n: Any) => n.title === "Bem-vindo ao WORK+ (Demo)");
  if (demoNotif) {
    demoNotif.title = "Bem-vindo ao WORK+";
    demoNotif.body = "A sua conta está pronta. Configure a empresa e convide a equipa para começar.";
    changed = true;
  }

  if (changed) save(db);
  return db;
}

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) { const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
  try { return upgrade(JSON.parse(raw)); } catch { const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
}
function save(db: Any) { localStorage.setItem(KEY, JSON.stringify(db)); }
function me(db: Any) { return db.users.find((u:Any)=>u.id===db.currentUserId); }
function pub(u: Any) { if(!u) return null; const {password, ...p} = u; return p; }
function roleFor(db: Any, wsId: string, userId: string) { return db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===userId)?.role ?? "MEMBER"; }
function canAssign(role: string, actorId: string, targetId: string) { if (actorId===targetId) return true; return ["OWNER","ADMIN","MANAGER"].includes(role); }


const isDoneLike = (t: Any) => t.statusKey === "DONE" || t.statusKey === "ARCHIVED" || !!t.completedAt;
const isOverdue = (t: Any) => !!t.dueDate && t.dueDate < today() && !isDoneLike(t);
const isNearEnd = (t: Any) => {
  if (!t.dueDate || isDoneLike(t)) return false;
  const due = new Date(t.dueDate + "T00:00:00").getTime();
  const nowT = new Date(today() + "T00:00:00").getTime();
  const diff = due - nowT;
  return diff >= 0 && diff <= 2 * 24 * 60 * 60 * 1000;
};
const overdue = (t: Any) => isOverdue(t);
const notifyOnce = (db: Any, n: Any) => {
  db.notifications = db.notifications || [];
  const exists = db.notifications.some((x: Any) => x.userId === n.userId && x.type === n.type && JSON.stringify(x.data || {}) === JSON.stringify(n.data || {}) && !x.readAt && String(x.createdAt || "").slice(0, 10) === String(n.createdAt || "").slice(0, 10));
  if (!exists) db.notifications.push(n);
};
const ensureDueNotifications = (db: Any) => {
  const nowIso = now();
  for (const t of (db.tasks || [])) {
    if (!t.assigneeUserId) continue;
    if (isOverdue(t)) notifyOnce(db, { id: uid(), userId: t.assigneeUserId, type: "task.overdue", title: "Tarefa atrasada", body: `A tarefa "${t.title}" passou do prazo e ainda não foi concluída.`, data: { taskId: t.id, projectId: t.projectId }, readAt: null, createdAt: nowIso });
    else if (isNearEnd(t)) notifyOnce(db, { id: uid(), userId: t.assigneeUserId, type: "task.near_due", title: "Prazo a aproximar-se", body: `A tarefa "${t.title}" está próxima do prazo final (${t.dueDate}).`, data: { taskId: t.id, projectId: t.projectId }, readAt: null, createdAt: nowIso });
  }
  for (const pr of (db.projects || [])) {
    const target = pr.responsibleUserId || pr.ownerUserId;
    if (!target || !pr.dueDate) continue;
    const due = new Date(pr.dueDate + "T00:00:00").getTime();
    const nowT = new Date(today() + "T00:00:00").getTime();
    const diff = due - nowT;
    const done = pr.status === "COMPLETED" || pr.status === "ARCHIVED";
    if (diff < 0 && !done) notifyOnce(db, { id: uid(), userId: target, type: "project.overdue", title: "Projeto atrasado", body: `O projeto "${pr.name}" passou do prazo final.`, data: { projectId: pr.id }, readAt: null, createdAt: nowIso });
    else if (diff >= 0 && diff <= 2 * 24 * 60 * 60 * 1000 && !done) notifyOnce(db, { id: uid(), userId: target, type: "project.near_due", title: "Projeto perto do fim", body: `O projeto "${pr.name}" está próximo do prazo final (${pr.dueDate}).`, data: { projectId: pr.id }, readAt: null, createdAt: nowIso });
  }
};
const enrichTask = (db: Any, t: Any) => {
  const a = db.users.find((x: Any) => x.id === t.assigneeUserId);
  const dep = (db.departments || []).find((d: Any) => d.id === t.departmentId);
  const responsible = db.users.find((x: Any) => x.id === (t.responsibleUserId || t.assigneeUserId));
  return { ...t, evidence: Array.isArray(t.evidence) ? t.evidence : [], isOverdue: isOverdue(t), isNearEnd: isNearEnd(t), assignee: a ? { id: a.id, name: a.name, email: a.email } : null, responsible: responsible ? { id: responsible.id, name: responsible.name, email: responsible.email } : null, department: dep ? { id: dep.id, name: dep.name } : null };
};
export async function mockRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const db = load();
  const method = (init?.method || "GET").toUpperCase();
  const body = init?.body ? JSON.parse(String(init.body)) : {};
  const p = path.replace(/^\/api\/v1/, "");
  const seg = p.split("/").filter(Boolean);

  const ok = (data: Any) => data as T;
  const err = (msg: string) => { const e:any = new Error(msg); e.code="MOCK_ERROR"; e.status=400; throw e; };

  // auth
  if (method==="POST" && p==="/auth/login") {
    const u = db.users.find((x:Any)=>x.email===body.email && x.password===body.password);
    if (!u) err("Email ou palavra-passe inválidos");
    db.currentUserId = u.id; save(db); return ok({ user: pub(u), session:{expiresAt: now()} });
  }
  if (method==="POST" && (p==="/auth/register/personal" || p==="/auth/register/organization")) {
    if (db.users.some((x:Any)=>x.email===body.email)) err("Já existe uma conta com este email");
    const id = uid();
    const u = { id, name: body.name, email: body.email, avatarUrl:null, emailVerifiedAt:null, password: body.password };
    db.users.push(u);
    if (p.endsWith("organization")) {
      const wsId=uid(), orgId=uid();
      db.workspaces.push({ id: wsId, name: body.organizationName, type:"ORGANIZATION", role:"OWNER", isDefault:true, slug: body.organizationName.toLowerCase().replace(/[^a-z0-9]+/g,'-') });
      db.organizations.push({ id: orgId, workspaceId: wsId, name: body.organizationName });
      db.companyProfiles.push({ workspaceId: wsId, legalName: body.organizationName, taxId: "", sector: "", size: "", website: "", phone: "", address: "", city: "", state: "", country: "", countryCode: "", language: "pt", description: "", configured: false, createdAt: now(), updatedAt: now() });
      db.memberships.push({ workspaceId: wsId, userId:id, role:"OWNER", name:body.name, email:body.email, status:"ACTIVE", jobTitle: "", departmentId: null, phone: "", location: "", startDate: null, managerUserId: null, employmentType: "FULL_TIME", notes: "" });
    } else {
      const wsId=uid();
      db.workspaces.push({ id: wsId, name: `Workspace de ${body.name.split(" ")[0]}`, type:"PERSONAL", role:"OWNER", isDefault:true, slug: "pessoal-"+id.slice(0,6) });
      db.memberships.push({ workspaceId: wsId, userId:id, role:"OWNER", name:body.name, email:body.email, status:"ACTIVE", jobTitle: "", departmentId: null, phone: "", location: "", startDate: null, managerUserId: null, employmentType: "FULL_TIME", notes: "" });
    }
    db.currentUserId = id; save(db); return ok({ user: pub(u), session:{expiresAt: now()} });
  }
  if (method==="POST" && p==="/auth/logout") { db.currentUserId = null; save(db); return ok({ loggedOut:true }); }
  if (method==="GET" && p==="/auth/me") {
    const u = me(db); if (!u) { const e:any=new Error("Não autenticado"); e.status=401; e.code="UNAUTHORIZED"; throw e; }
    const ws = db.workspaces.filter((w:Any)=>db.memberships.some((m:Any)=>m.workspaceId===w.id && m.userId===u.id)).map((w:Any)=>({ ...w, role: roleFor(db,w.id,u.id) }));
    return ok({ user: pub(u), workspaces: ws });
  }
  if (method==="POST" && p==="/auth/forgot-password") return ok({ requested:true });
  if (method==="POST" && p==="/auth/reset-password") return ok({ reset:true });
  if (method==="POST" && p==="/auth/verify-email") return ok({ verified:true });
  if (method==="POST" && p==="/auth/invitations/accept") { const u=me(db); return ok({ user: pub(u), accepted:true, session:{expiresAt:now()} }); }

  const u = me(db);
  const uidMe = u?.id ?? "";
  // workspaces
  if (method==="GET" && p==="/workspaces") {
    const ws = db.workspaces.filter((w:Any)=>db.memberships.some((m:Any)=>m.workspaceId===w.id && m.userId===uidMe)).map((w:Any)=>({ ...w, role: roleFor(db,w.id,uidMe) }));
    return ok(ws);
  }
  const memberView = (m: Any) => {
    const dep = db.departments.find((d: Any) => d.id === m.departmentId);
    const mgr = m.managerUserId
      ? db.memberships.find((x: Any) => x.workspaceId === m.workspaceId && x.userId === m.managerUserId)
      : null;
    return {
      id: m.userId,
      name: m.name,
      email: m.email,
      role: m.role,
      status: m.status,
      jobTitle: m.jobTitle ?? "",
      departmentId: m.departmentId ?? null,
      departmentName: dep?.name ?? null,
      departmentColor: dep?.color ?? null,
      phone: m.phone ?? "",
      location: m.location ?? "",
      startDate: m.startDate ?? null,
      managerUserId: m.managerUserId ?? null,
      managerName: mgr?.name ?? null,
      employmentType: m.employmentType ?? "FULL_TIME",
      notes: m.notes ?? "",
    };
  };

  if (seg[0]==="workspaces" && seg[2]==="members" && method==="GET") {
    const wsId=seg[1] ?? "";
    return ok(db.memberships.filter((m:Any)=>m.workspaceId===wsId).map(memberView));
  }
  if (seg[0]==="workspaces" && seg[2]==="members" && method==="POST") {
    const wsId=seg[1] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN","MANAGER"].includes(actorRole)) { const e:any=new Error("Não tem permissão para adicionar membros"); e.status=403; e.code="FORBIDDEN"; throw e; }
    if (!body.name || !body.email) err("Nome e email são obrigatórios");
    if (db.memberships.some((m:Any)=>m.workspaceId===wsId && m.email===body.email)) err("Já existe um membro com este email");
    let usr = db.users.find((x:Any)=>x.email===body.email);
    if (!usr) { usr = { id: uid(), name: body.name, email: body.email, avatarUrl: null, emailVerifiedAt: null, password: uid() }; db.users.push(usr); }
    const membership = {
      workspaceId: wsId, userId: usr.id, role: body.role || "MEMBER", name: body.name, email: body.email,
      status: body.invite === false ? "ACTIVE" : "INVITED",
      jobTitle: body.jobTitle || "", departmentId: body.departmentId || null, phone: body.phone || "",
      location: body.location || "", startDate: body.startDate || null, managerUserId: body.managerUserId || null,
      employmentType: body.employmentType || "FULL_TIME", notes: body.notes || "",
    };
    db.memberships.push(membership);
    if (membership.status === "INVITED") {
      db.invitations.push({ id: uid(), workspaceId: wsId, email: body.email, role: membership.role, status: "PENDING", name: body.name, departmentId: membership.departmentId, jobTitle: membership.jobTitle });
    }
    save(db);
    return ok(memberView(membership));
  }
  if (seg[0]==="workspaces" && seg[2]==="members" && seg.length===4 && method==="PATCH") {
    const wsId=seg[1] ?? "", targetId=seg[3] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN","MANAGER"].includes(actorRole)) { const e:any=new Error("Não tem permissão para editar membros"); e.status=403; e.code="FORBIDDEN"; throw e; }
    const mem = db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===targetId);
    if (!mem) err("Membro não encontrado");
    const fields = ["role","jobTitle","departmentId","phone","location","startDate","managerUserId","employmentType","notes","status"];
    for (const f of fields) if (body[f] !== undefined) mem[f] = body[f] === "" && (f==="departmentId"||f==="managerUserId"||f==="startDate") ? null : body[f];
    if (body.name !== undefined) mem.name = body.name;
    if (body.email !== undefined) mem.email = body.email;
    const usr = db.users.find((x:Any)=>x.id===targetId);
    if (usr) { if (body.name !== undefined) usr.name = body.name; if (body.email !== undefined) usr.email = body.email; }
    save(db);
    return ok(memberView(mem));
  }
  if (seg[0]==="workspaces" && seg[2]==="members" && seg.length===4 && method==="DELETE") {
    const wsId=seg[1] ?? "", targetId=seg[3] ?? "";
    if (targetId === uidMe) err("Não pode remover a sua própria conta");
    const mem = db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===targetId);
    if (!mem) err("Membro não encontrado");
    if (mem.role === "OWNER") err("O proprietário do espaço não pode ser removido");
    db.memberships = db.memberships.filter((m:Any)=>!(m.workspaceId===wsId && m.userId===targetId));
    db.invitations = db.invitations.filter((i:Any)=>!(i.workspaceId===wsId && i.email===mem.email));
    save(db);
    return ok({ removed: true });
  }
  if (seg[0]==="workspaces" && seg[2]==="invitations" && method==="GET") return ok(db.invitations.filter((i:Any)=>i.workspaceId===(seg[1]??"")));
  if (seg[0]==="workspaces" && seg[2]==="invitations" && method==="POST") {
    const inv = { id:uid(), workspaceId:seg[1]??"", email:body.email, role:body.role, status:"PENDING", name: body.name || "", departmentId: body.departmentId || null, jobTitle: body.jobTitle || "" };
    db.invitations.push(inv); save(db); return ok({ invitation: inv, devToken: `inv_${inv.id.slice(0, 10)}` });
  }

  // company profile
  if (seg[0]==="workspaces" && seg[2]==="company" && method==="GET") {
    const wsId=seg[1] ?? "";
    let profile = db.companyProfiles.find((p:Any)=>p.workspaceId===wsId);
    if (!profile) {
      profile = { workspaceId: wsId, legalName: db.organizations.find((o:Any)=>o.workspaceId===wsId)?.name ?? db.workspaces.find((w:Any)=>w.id===wsId)?.name ?? "", taxId:"", sector:"", size:"", website:"", phone:"", address:"", city:"", state:"", country:"", countryCode:"", language:"pt", description:"", configured:false, createdAt: now(), updatedAt: now() };
      db.companyProfiles.push(profile); save(db);
    }
    const departments = db.departments.filter((d:Any)=>d.workspaceId===wsId);
    return ok({ ...profile, stats: {
      members: db.memberships.filter((m:Any)=>m.workspaceId===wsId).length,
      departments: departments.length,
      departmentsWithHead: departments.filter((d:Any)=>!!d.headUserId).length,
      announcements: db.announcements.filter((a:Any)=>a.workspaceId===wsId).length,
    }});
  }
  if (seg[0]==="workspaces" && seg[2]==="company" && method==="PATCH") {
    const wsId=seg[1] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN"].includes(actorRole)) { const e:any=new Error("Apenas owner ou administrador podem editar a empresa"); e.status=403; e.code="FORBIDDEN"; throw e; }
    let profile = db.companyProfiles.find((p:Any)=>p.workspaceId===wsId);
    if (!profile) { profile = { workspaceId: wsId, createdAt: now() }; db.companyProfiles.push(profile); }
    const fields = ["legalName","taxId","sector","size","website","phone","address","city","state","country","countryCode","language","description","configured"];
    for (const f of fields) if (body[f] !== undefined) profile[f] = body[f];
    profile.updatedAt = now();
    const org = db.organizations.find((o:Any)=>o.workspaceId===wsId);
    if (org && body.legalName) org.name = body.legalName;
    const ws = db.workspaces.find((w:Any)=>w.id===wsId);
    if (ws && body.legalName) ws.name = body.legalName;
    save(db);
    return ok(profile);
  }

  // departments
  if (seg[0]==="workspaces" && seg[2]==="departments" && seg.length===3 && method==="GET") {
    const wsId=seg[1] ?? "";
    return ok(db.departments.filter((d:Any)=>d.workspaceId===wsId).map((d:Any)=>{
      const head = db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===d.headUserId);
      return { ...d, headName: head?.name ?? null, headJobTitle: head?.jobTitle ?? null, memberCount: db.memberships.filter((m:Any)=>m.workspaceId===wsId && m.departmentId===d.id).length };
    }));
  }
  if (seg[0]==="workspaces" && seg[2]==="departments" && seg.length===3 && method==="POST") {
    const wsId=seg[1] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN","MANAGER"].includes(actorRole)) { const e:any=new Error("Sem permissão para criar departamentos"); e.status=403; e.code="FORBIDDEN"; throw e; }
    if (!body.name || !String(body.name).trim()) err("Indique o nome do departamento");
    if (db.departments.some((d:Any)=>d.workspaceId===wsId && d.name.toLowerCase()===String(body.name).trim().toLowerCase())) err("Já existe um departamento com este nome");
    const dep = { id: uid(), workspaceId: wsId, name: String(body.name).trim(), description: body.description || "", headUserId: body.headUserId || null, color: body.color || "#2f6bff", createdAt: now() };
    db.departments.push(dep); save(db);
    return ok(dep);
  }
  if (seg[0]==="workspaces" && seg[2]==="departments" && seg.length===4 && method==="PATCH") {
    const wsId=seg[1] ?? "", depId=seg[3] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN","MANAGER"].includes(actorRole)) { const e:any=new Error("Sem permissão para editar departamentos"); e.status=403; e.code="FORBIDDEN"; throw e; }
    const dep = db.departments.find((d:Any)=>d.workspaceId===wsId && d.id===depId);
    if (!dep) err("Departamento não encontrado");
    for (const f of ["name","description","headUserId","color"]) if (body[f] !== undefined) dep[f] = body[f] === "" && f === "headUserId" ? null : body[f];
    save(db);
    return ok(dep);
  }
  if (seg[0]==="workspaces" && seg[2]==="departments" && seg.length===4 && method==="DELETE") {
    const wsId=seg[1] ?? "", depId=seg[3] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN","MANAGER"].includes(actorRole)) { const e:any=new Error("Sem permissão para remover departamentos"); e.status=403; e.code="FORBIDDEN"; throw e; }
    const hasMembers = db.memberships.some((m:Any)=>m.workspaceId===wsId && m.departmentId===depId);
    if (hasMembers) err("Mova os membros deste departamento antes de o remover");
    db.departments = db.departments.filter((d:Any)=>!(d.workspaceId===wsId && d.id===depId));
    save(db);
    return ok({ removed: true });
  }

  // internal communication / announcements
  if (seg[0]==="workspaces" && seg[2]==="announcements" && seg.length===3 && method==="GET") {
    const wsId=seg[1] ?? "";
    const items = db.announcements.filter((a:Any)=>a.workspaceId===wsId).map((a:Any)=>{
      const author = db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===a.authorUserId);
      const dep = a.audience && a.audience !== "ALL" ? db.departments.find((d:Any)=>d.id===a.audience) : null;
      return {
        ...a,
        authorName: author?.name ?? "WORK+",
        authorRole: author?.role ?? "MEMBER",
        authorJobTitle: author?.jobTitle ?? "",
        audienceName: dep?.name ?? null,
        commentCount: db.announcementComments.filter((c:Any)=>c.announcementId===a.id).length,
        canManage: a.authorUserId === uidMe || ["OWNER","ADMIN"].includes(roleFor(db, wsId, uidMe)),
      };
    }).sort((a:Any,b:Any)=> (b.pinned?1:0)-(a.pinned?1:0) || String(b.createdAt).localeCompare(String(a.createdAt)));
    return ok(items);
  }
  if (seg[0]==="workspaces" && seg[2]==="announcements" && seg.length===3 && method==="POST") {
    const wsId=seg[1] ?? "";
    const actorRole = roleFor(db, wsId, uidMe);
    if (!["OWNER","ADMIN","MANAGER"].includes(actorRole)) { const e:any=new Error("Apenas gestores podem publicar comunicados"); e.status=403; e.code="FORBIDDEN"; throw e; }
    if (!body.title || !body.body) err("Título e mensagem são obrigatórios");
    const ann = { id: uid(), workspaceId: wsId, title: body.title, body: body.body, authorUserId: uidMe, audience: body.audience || "ALL", pinned: !!body.pinned, createdAt: now() };
    db.announcements.push(ann); save(db);
    return ok(ann);
  }
  if (seg[0]==="workspaces" && seg[2]==="announcements" && seg.length===4 && method==="PATCH") {
    const wsId=seg[1] ?? "", annId=seg[3] ?? "";
    const ann = db.announcements.find((a:Any)=>a.workspaceId===wsId && a.id===annId);
    if (!ann) err("Comunicado não encontrado");
    const actorRole = roleFor(db, wsId, uidMe);
    if (!(ann.authorUserId === uidMe || ["OWNER","ADMIN"].includes(actorRole))) { const e:any=new Error("Sem permissão para editar este comunicado"); e.status=403; e.code="FORBIDDEN"; throw e; }
    for (const f of ["title","body","audience","pinned"]) if (body[f] !== undefined) ann[f] = body[f];
    save(db);
    return ok(ann);
  }
  if (seg[0]==="workspaces" && seg[2]==="announcements" && seg.length===4 && method==="DELETE") {
    const wsId=seg[1] ?? "", annId=seg[3] ?? "";
    const ann = db.announcements.find((a:Any)=>a.workspaceId===wsId && a.id===annId);
    if (!ann) err("Comunicado não encontrado");
    const actorRole = roleFor(db, wsId, uidMe);
    if (!(ann.authorUserId === uidMe || ["OWNER","ADMIN"].includes(actorRole))) { const e:any=new Error("Sem permissão para remover este comunicado"); e.status=403; e.code="FORBIDDEN"; throw e; }
    db.announcements = db.announcements.filter((a:Any)=>!(a.workspaceId===wsId && a.id===annId));
    db.announcementComments = db.announcementComments.filter((c:Any)=>c.announcementId!==annId);
    save(db);
    return ok({ removed: true });
  }
  if (seg[0]==="workspaces" && seg[2]==="announcements" && seg[4]==="comments" && method==="GET") {
    const annId=seg[3] ?? "";
    return ok(db.announcementComments.filter((c:Any)=>c.announcementId===annId).map((c:Any)=>{
      const usr = db.memberships.find((m:Any)=>m.workspaceId===seg[1] && m.userId===c.userId);
      return { ...c, userName: usr?.name ?? "WORK+", userJobTitle: usr?.jobTitle ?? "" };
    }).sort((a:Any,b:Any)=>String(a.createdAt).localeCompare(String(b.createdAt))));
  }
  if (seg[0]==="workspaces" && seg[2]==="announcements" && seg[4]==="comments" && method==="POST") {
    if (!body.body) err("Escreva um comentário");
    const comment = { id: uid(), announcementId: seg[3] ?? "", userId: uidMe, body: body.body, createdAt: now() };
    db.announcementComments.push(comment); save(db);
    const usr = db.memberships.find((m:Any)=>m.workspaceId===seg[1] && m.userId===uidMe);
    return ok({ ...comment, userName: usr?.name ?? "WORK+", userJobTitle: usr?.jobTitle ?? "" });
  }
  if (seg[0]==="workspaces" && seg[2]==="projects" && method==="GET") {
    const wsId=seg[1] ?? ""; ensureDueNotifications(db); save(db);
    return ok(db.projects.filter((pr:Any)=>pr.workspaceId===wsId && (pr.type!=="PERSONAL" || pr.ownerUserId===uidMe)).map((pr:Any)=>{
      const dep = (db.departments||[]).find((d:Any)=>d.id===pr.departmentId);
      const responsible = db.users.find((x:Any)=>x.id===(pr.responsibleUserId||pr.ownerUserId));
      const pts = db.tasks.filter((t:Any)=>t.projectId===pr.id);
      const nearEnd = !!pr.dueDate && pr.dueDate >= today() && (new Date(pr.dueDate+"T00:00:00").getTime() - new Date(today()+"T00:00:00").getTime()) <= 2*24*60*60*1000 && pr.status !== "COMPLETED" && pr.status !== "ARCHIVED";
      return { ...pr, department: dep?{id:dep.id,name:dep.name}:null, responsible: responsible?{id:responsible.id,name:responsible.name}:null, taskCount: pts.length, overdueCount: pts.filter(isOverdue).length, isOverdue: !!pr.dueDate && pr.dueDate < today() && pr.status !== "COMPLETED" && pr.status !== "ARCHIVED", isNearEnd: nearEnd };
    }));
  }
  if (seg[0]==="workspaces" && seg[2]==="projects" && method==="POST") {
    const wsId=seg[1] ?? ""; const role = roleFor(db,wsId,uidMe);
    if (body.type==="SHARED" && !["OWNER","ADMIN","MANAGER"].includes(role)) err("Apenas gestores/admin/owner podem criar projetos partilhados");
    const proj = { id:uid(), workspaceId:wsId, organizationId: db.organizations.find((o:Any)=>o.workspaceId===wsId)?.id ?? null, name:body.name, description:body.description||"", type:body.type||"PERSONAL", visibility: body.type==="PERSONAL"?"PRIVATE":"INTERNAL", status:"ACTIVE", priority: body.priority||"MEDIUM", ownerUserId:u.id, startDate: body.startDate||null, dueDate: body.dueDate||null, departmentId: body.departmentId||null, responsibleUserId: body.responsibleUserId || body.ownerUserId || u.id, comment: body.comment||"" };
    db.projects.push(proj);
    const sts = defaultStatuses(proj.id);
    db.statuses.push(...sts);
    if (proj.responsibleUserId && proj.responsibleUserId !== u.id) {
      db.notifications.push({ id: uid(), userId: proj.responsibleUserId, type:"project.assigned", title:"Novo projeto atribuído", body:`Foi-lhe atribuído o projeto "${proj.name}".`, data:{ projectId: proj.id }, readAt:null, createdAt: now() });
    }
    save(db); return ok(proj);
  }
  if (seg[0]==="workspaces" && seg[2]==="analytics" && method==="GET") {
    const wsId = seg[1];
    ensureDueNotifications(db); save(db);
    const ts = db.tasks.filter((t:Any)=>t.workspaceId===wsId);
    const ps = db.projects.filter((p:Any)=>p.workspaceId===wsId && (p.type!=="PERSONAL" || p.ownerUserId===uidMe));
    const mine = ts.filter((t:Any)=>t.assigneeUserId===uidMe);
    const total = ts.length;
    const completed = ts.filter((t:Any)=>isDoneLike(t)).length;
    const overdueCount = ts.filter(isOverdue).length;
    return ok({
      totals: { projects: ps.length, tasks: total, completed, pending: ts.filter((t:Any)=>!isDoneLike(t)).length, inProgress: ts.filter((t:Any)=>t.statusKey==="IN_PROGRESS").length, overdue: overdueCount },
      personal: { assigned: mine.length, completed: mine.filter((t:Any)=>isDoneLike(t)).length, pending: mine.filter((t:Any)=>!isDoneLike(t)).length, overdue: mine.filter(isOverdue).length, inProgress: mine.filter((t:Any)=>t.statusKey==="IN_PROGRESS").length },
      rates: { completionRate: total ? Math.round((completed/total)*100) : 0, overdueRate: total ? Math.round((overdueCount/total)*100) : 0 }
    });
  }

  if (seg[0]==="workspaces" && seg[2]==="my-tasks" && method==="GET") {
    ensureDueNotifications(db); save(db);
    return ok(db.tasks.filter((t:Any)=>t.workspaceId===seg[1] && t.assigneeUserId===u?.id).map((t:Any)=>enrichTask(db,t)));
  }
  // projects
  if (seg[0]==="projects" && seg.length===2 && method==="GET") {
    const pr = db.projects.find((x:Any)=>x.id===seg[1]); if(!pr) err("Projeto não encontrado");
    const sts = db.statuses.filter((s:Any)=>s.projectId===pr.id).sort((a:Any,b:Any)=>a.sortOrder-b.sortOrder);
    const dep = (db.departments||[]).find((d:Any)=>d.id===pr.departmentId);
    const responsible = db.users.find((x:Any)=>x.id===(pr.responsibleUserId||pr.ownerUserId));
    return ok({ project: { ...pr, department: dep?{id:dep.id,name:dep.name}:null, responsible: responsible?{id:responsible.id,name:responsible.name}:null, isOverdue: !!pr.dueDate && pr.dueDate < today() && pr.status !== "COMPLETED" && pr.status !== "ARCHIVED" }, statuses: sts, myRole: roleFor(db,pr.workspaceId,u?.id), isMember:true });
  }
  if (seg[0]==="projects" && seg[2]==="tasks" && method==="GET") {
    ensureDueNotifications(db); save(db);
    const list = db.tasks.filter((t:Any)=>t.projectId===seg[1]).map((t:Any)=>enrichTask(db,t));
    return ok(list);
  }
    if (seg[0]==="projects" && seg[2]==="tasks" && method==="POST") {
    const pr = db.projects.find((x:Any)=>x.id===seg[1]); if(!pr) err("Projeto não encontrado");
    const role = roleFor(db, pr.workspaceId, u.id);
    let assigneeUserId = body.assigneeUserId ?? null;
    if (assigneeUserId && !canAssign(role, u.id, assigneeUserId)) err("Membros s? podem autoatribuir tarefas");
    const statusKey = body.statusKey || (assigneeUserId ? "ASSIGNED" : "TODO");
    const task = { id:uid(), workspaceId:pr.workspaceId, organizationId:pr.organizationId, projectId:pr.id, statusKey, title:body.title, description:body.description||"", priority:body.priority||"MEDIUM", creatorUserId:u.id, assigneeUserId, responsibleUserId: body.responsibleUserId || assigneeUserId || null, departmentId: body.departmentId||null, startDate:body.startDate||null, dueDate:body.dueDate||null, completedAt:null, evidence: Array.isArray(body.evidence)? body.evidence : [], comment: body.comment||"", createdAt:now(), updatedAt:now() };
    db.tasks.push(task);
    if (assigneeUserId && assigneeUserId !== u.id) {
      db.notifications.push({ id: uid(), userId: assigneeUserId, type:"task.assigned", title:"Nova tarefa atribuída", body:`Foi-lhe atribuída a tarefa \"${task.title}\".`, data:{ taskId: task.id, projectId: pr.id }, readAt:null, createdAt: now() });
    }
    save(db); return ok(enrichTask(db, task));
  }
  // tasks
  if (seg[0]==="tasks" && seg.length===2 && method==="GET") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); return ok({ ...enrichTask(db,t), comments:[], activity:[] }); }
  if (seg[0]==="tasks" && seg[2]==="transition" && method==="POST") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); t.statusKey=body.statusKey; t.completedAt = (body.statusKey==="DONE" || body.statusKey==="ARCHIVED") ? (t.completedAt || now()) : null; t.updatedAt=now(); save(db); return ok(enrichTask(db,t)); }
  if (seg[0]==="tasks" && seg[2]==="self-assign" && method==="POST") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); t.assigneeUserId=u.id; if(!t.responsibleUserId) t.responsibleUserId=u.id; if(t.statusKey==="TODO") t.statusKey="ASSIGNED"; t.updatedAt=now(); save(db); return ok(enrichTask(db,t)); }
  if (seg[0]==="tasks" && seg[2]==="assign" && method==="POST") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); const role=roleFor(db,t.workspaceId,u.id); if(!canAssign(role,u.id,body.userId)) { const e:any=new Error("Não tem permissão para atribuir tarefas a outros utilizadores"); e.status=403; e.code="FORBIDDEN"; throw e; } t.assigneeUserId=body.userId; t.responsibleUserId = body.userId; if(t.statusKey==="TODO") t.statusKey="ASSIGNED"; t.updatedAt=now(); if (body.userId && body.userId !== u.id) db.notifications.push({ id: uid(), userId: body.userId, type:"task.assigned", title:"Nova tarefa atribuída", body:`Foi-lhe atribuída a tarefa "${t.title}".`, data:{ taskId: t.id, projectId: t.projectId }, readAt:null, createdAt: now() }); save(db); return ok(enrichTask(db,t)); }
  if (seg[0]==="tasks" && method==="PATCH") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); const prevAssignee = t.assigneeUserId; Object.assign(t, body, {updatedAt:now()}); if (body.statusKey) t.completedAt = (body.statusKey==="DONE"||body.statusKey==="ARCHIVED") ? (t.completedAt||now()) : null; if (Array.isArray(body.evidence)) t.evidence = body.evidence; if (body.assigneeUserId && body.assigneeUserId !== prevAssignee) { if (t.statusKey==="TODO") t.statusKey = "ASSIGNED"; if (body.assigneeUserId !== u.id) db.notifications.push({ id: uid(), userId: body.assigneeUserId, type:"task.assigned", title:"Nova tarefa atribuída", body:`Foi-lhe atribuída a tarefa "${t.title}".`, data:{ taskId: t.id, projectId: t.projectId }, readAt:null, createdAt: now() }); } save(db); return ok(enrichTask(db,t)); }
  if (seg[0]==="tasks" && seg[2]==="comments") { return ok([]); }

  // chat
  if (seg[0]==="workspaces" && seg[2]==="chats" && seg.length===3 && method==="GET") {
    const wsId = seg[1] ?? "";
    const uidMe = u?.id ?? "";
    if (!db.memberships.some((m:Any)=>m.workspaceId===wsId && m.userId===uidMe)) err("Sem acesso");
    const myMembership = db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===uidMe);
    const myDep = myMembership?.departmentId ?? null;
    const role = roleFor(db, wsId, uidMe);
    const list = (db.chats||[]).filter((c:Any)=>c.workspaceId===wsId).filter((c:Any)=>{
      if (c.type === "general") return true;
      if (c.type === "direct") return Array.isArray(c.memberIds) && c.memberIds.includes(uidMe);
      if (c.type === "department") {
        if (["OWNER","ADMIN","MANAGER"].includes(role)) return true;
        return c.departmentId && myDep && c.departmentId === myDep;
      }
      return false;
    }).map((c:Any)=>{
      const last = (db.chatMessages||[]).filter((m:Any)=>m.chatId===c.id).sort((a:Any,b:Any)=>String(b.createdAt).localeCompare(String(a.createdAt)))[0] || null;
      let displayName = c.name;
      if (c.type === "direct") {
        const otherId = (c.memberIds||[]).find((id:string)=>id!==uidMe);
        const other = db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===otherId) || db.users.find((x:Any)=>x.id===otherId);
        displayName = other?.name || displayName || "Conversa";
      }
      return { ...c, displayName, lastMessage: last ? { body: last.body, authorName: last.authorName, createdAt: last.createdAt } : null };
    }).sort((a:Any,b:Any)=>{
      const ta = a.lastMessage?.createdAt || a.updatedAt || a.createdAt || "";
      const tb = b.lastMessage?.createdAt || b.updatedAt || b.createdAt || "";
      if (a.type === "general" && b.type !== "general") return -1;
      if (b.type === "general" && a.type !== "general") return 1;
      return String(tb).localeCompare(String(ta));
    });
    return ok(list);
  }
  if (seg[0]==="workspaces" && seg[2]==="chats" && seg[3]==="direct" && method==="POST") {
    const wsId = seg[1] ?? "";
    const uidMe = u?.id ?? "";
    if (!db.memberships.some((m:Any)=>m.workspaceId===wsId && m.userId===uidMe)) err("Sem acesso");
    const otherId = String(body.memberId || "");
    if (!otherId) err("Membro obrigatorio");
    if (otherId === uidMe) err("Nao pode criar conversa consigo mesmo");
    if (!db.memberships.some((m:Any)=>m.workspaceId===wsId && m.userId===otherId)) err("Membro nao encontrado");
    let chat = (db.chats||[]).find((c:Any)=>c.workspaceId===wsId && c.type==="direct" && Array.isArray(c.memberIds) && c.memberIds.includes(uidMe) && c.memberIds.includes(otherId) && c.memberIds.length===2);
    if (!chat) {
      chat = { id: uid(), workspaceId: wsId, type: "direct", name: "Direct", departmentId: null, memberIds: [uidMe, otherId], createdAt: now(), updatedAt: now() };
      db.chats.push(chat); save(db);
    }
    return ok(chat);
  }
  if (seg[0]==="chats" && seg.length===3 && seg[2]==="messages" && method==="GET") {
    const chat = (db.chats||[]).find((c:Any)=>c.id===seg[1]); if(!chat) err("Chat nao encontrado");
    const uidMe = u?.id ?? "";
    if (!db.memberships.some((m:Any)=>m.workspaceId===chat.workspaceId && m.userId===uidMe)) err("Sem acesso");
    const msgs = (db.chatMessages||[]).filter((m:Any)=>m.chatId===chat.id).sort((a:Any,b:Any)=>String(a.createdAt).localeCompare(String(b.createdAt)));
    return ok(msgs);
  }
  if (seg[0]==="chats" && seg.length===3 && seg[2]==="messages" && method==="POST") {
    const chat = (db.chats||[]).find((c:Any)=>c.id===seg[1]); if(!chat) err("Chat nao encontrado");
    const uidMe = u?.id ?? "";
    if (!db.memberships.some((m:Any)=>m.workspaceId===chat.workspaceId && m.userId===uidMe)) err("Sem acesso");
    if (chat.type === "direct" && !(chat.memberIds||[]).includes(uidMe)) err("Sem acesso a esta conversa");
    const bodyText = String(body.body || "").trim();
    if (!bodyText) err("Mensagem vazia");
    const msg = { id: uid(), chatId: chat.id, workspaceId: chat.workspaceId, authorId: uidMe, authorName: u?.name ?? "Utilizador", body: bodyText.slice(0, 2000), createdAt: now() };
    db.chatMessages.push(msg);
    chat.updatedAt = msg.createdAt;
    save(db);
    return ok(msg);
  }

  // AI (test/local assistant based on real workspace data)
  if (seg[0]==="workspaces" && seg[2]==="ai" && method==="POST") {
    const wsId = seg[1];
    const ts = db.tasks.filter((t:Any)=>t.workspaceId===wsId);
    const ps = db.projects.filter((p:Any)=>p.workspaceId===wsId);
    const members = db.memberships.filter((m:Any)=>m.workspaceId===wsId);
    const overdue = ts.filter((t:Any)=>!!t.dueDate && t.dueDate < today() && t.statusKey!=="DONE" && !t.completedAt);
    const pending = ts.filter((t:Any)=>!(t.statusKey==="DONE"||t.completedAt));
    const done = ts.filter((t:Any)=>t.statusKey==="DONE"||t.completedAt);
    const inProgress = ts.filter((t:Any)=>t.statusKey==="IN_PROGRESS");
    const prompt = String(body.prompt || body.message || "").toLowerCase();
    const lang = String(body.lang || "pt");
    const isPt = lang !== "en";
    const lines = [];
    if (isPt) {
      lines.push(`Resumo do workspace: ${ps.length} projeto(s), ${ts.length} tarefa(s), ${members.length} membro(s).`);
      lines.push(`Estado: ${done.length} concluída(s), ${inProgress.length} em progresso, ${pending.length} pendente(s), ${overdue.length} atrasada(s).`);
      if (overdue.length) lines.push(`Atenção: há ${overdue.length} tarefa(s) atrasada(s). Priorize revisão de prazos e responsáveis.`);
      else lines.push("Sem tarefas atrasadas no momento.");
      if (pending.length) lines.push(`Próximo passo sugerido: concluir as ${Math.min(3,pending.length)} tarefa(s) pendentes mais prioritárias.`);
      if (prompt.includes("risco") || prompt.includes("risk")) lines.push(`Risco atual: ${overdue.length ? "médio/alto por atrasos" : "baixo"}.`);
      if (prompt.includes("resumo") || prompt.includes("summary") || prompt.includes("semana")) lines.push("Resumo semanal: foque em fechar tarefas em progresso e destravar pendentes.");
    } else {
      lines.push(`Workspace summary: ${ps.length} project(s), ${ts.length} task(s), ${members.length} member(s).`);
      lines.push(`Status: ${done.length} done, ${inProgress.length} in progress, ${pending.length} pending, ${overdue.length} overdue.`);
      if (overdue.length) lines.push(`Attention: ${overdue.length} overdue task(s). Prioritize deadline and owner review.`);
      else lines.push("No overdue tasks right now.");
      if (pending.length) lines.push(`Suggested next step: close the top ${Math.min(3,pending.length)} pending task(s).`);
      if (prompt.includes("risk")) lines.push(`Current risk: ${overdue.length ? "medium/high due to overdue items" : "low"}.`);
      if (prompt.includes("summary") || prompt.includes("week")) lines.push("Weekly summary: focus on finishing in-progress work and unblocking pending tasks.");
    }
    return ok({ reply: lines.join("\n"), meta: { projects: ps.length, tasks: ts.length, overdue: overdue.length, pending: pending.length, done: done.length } });
  }

  // notifications
  if (p==="/notifications" && method==="GET") { ensureDueNotifications(db); save(db); return ok(db.notifications.filter((n:Any)=>n.userId===u?.id).sort((a:Any,b:Any)=>String(b.createdAt).localeCompare(String(a.createdAt)))); }
  if (p==="/notifications/read-all" && method==="POST") { for (const n of db.notifications.filter((n:Any)=>n.userId===u?.id && !n.readAt)) n.readAt=now(); save(db); return ok({ok:true}); }
  if (seg[0]==="notifications" && seg[2]==="read") { const n=db.notifications.find((x:Any)=>x.id===seg[1]); if(n) n.readAt=now(); save(db); return ok({read:true}); }

  
  // notes
  if (seg[0]==="workspaces" && seg[2]==="notes" && seg.length===3 && method==="GET") {
    return ok((db.notes||[]).filter((n:Any)=>n.workspaceId===seg[1]).sort((a:Any,b:Any)=>String(b.updatedAt).localeCompare(String(a.updatedAt))));
  }
  if (seg[0]==="workspaces" && seg[2]==="notes" && seg.length===3 && method==="POST") {
    const note = { id: uid(), workspaceId: seg[1], authorUserId: uidMe, title: body.title || "Sem título", content: body.content || "", createdAt: now(), updatedAt: now() };
    db.notes.push(note); save(db); return ok(note);
  }
  if (seg[0]==="workspaces" && seg[2]==="notes" && seg.length===4 && method==="PATCH") {
    const n = (db.notes||[]).find((x:Any)=>x.workspaceId===seg[1] && x.id===seg[3]);
    if(!n) err("Nota não encontrada");
    Object.assign(n, { title: body.title ?? n.title, content: body.content ?? n.content, updatedAt: now() });
    save(db); return ok(n);
  }
  if (seg[0]==="workspaces" && seg[2]==="notes" && seg.length===4 && method==="DELETE") {
    db.notes = (db.notes||[]).filter((x:Any)=>!(x.workspaceId===seg[1] && x.id===seg[3])); save(db); return ok({deleted:true});
  }

  // meetings
  if (seg[0]==="workspaces" && seg[2]==="meetings" && seg.length===3 && method==="GET") {
    return ok((db.meetings||[]).filter((m:Any)=>m.workspaceId===seg[1]).sort((a:Any,b:Any)=>String(b.createdAt).localeCompare(String(a.createdAt))));
  }
  if (seg[0]==="workspaces" && seg[2]==="meetings" && seg.length===3 && method==="POST") {
    const meeting = { id: uid(), workspaceId: seg[1], code: Math.random().toString(36).slice(2,8)+"-"+Math.random().toString(36).slice(2,6), title: body.title || "Reunião", description: body.description || "", scheduledAt: body.scheduledAt || null, createdByUserId: uidMe, createdAt: now() };
    db.meetings.push(meeting); save(db); return ok(meeting);
  }
  if (seg[0]==="workspaces" && seg[2]==="meetings" && seg.length===4 && method==="DELETE") {
    db.meetings = (db.meetings||[]).filter((x:Any)=>!(x.workspaceId===seg[1] && x.id===seg[3])); save(db); return ok({deleted:true});
  }
  // public meeting by code (no auth needed in real API; here mock works too)
  if (seg[0]==="meetings" && seg[1]==="code" && seg[2] && method==="GET") {
    const meeting = (db.meetings||[]).find((m:Any)=>m.code===seg[2]);
    if(!meeting) err("Reunião não encontrada");
    return ok({ code: meeting.code, title: meeting.title, description: meeting.description, scheduledAt: meeting.scheduledAt });
  }

  err(`Mock: rota não implementada ${method} ${p}`);
  return undefined as T;
}
