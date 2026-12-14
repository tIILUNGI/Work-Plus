// DEMO MODE (localStorage) — apenas para demonstração sem BD/API.
// NÃO é a base de dados principal do produto. Quando a API real estiver disponível, ela será usada.
type Any = any;
const KEY = "workplus_demo_v1";

function uid() { return (crypto as any).randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36); }
function now() { return new Date().toISOString(); }
function today() { return new Date().toISOString().slice(0,10); }

function seed() {
  const ownerId = uid(), managerId = uid(), memberId = uid();
  const wsId = uid(), orgId = uid();
  const p1 = uid(), p2 = uid();
  const statuses = (projectId: string) => [
    { id: uid(), projectId, name: "Backlog", key: "BACKLOG", color: "#6b7280", sortOrder: 0, isFinal: false },
    { id: uid(), projectId, name: "A Fazer", key: "TODO", color: "#3b82f6", sortOrder: 1, isFinal: false },
    { id: uid(), projectId, name: "Em Progresso", key: "IN_PROGRESS", color: "#f59e0b", sortOrder: 2, isFinal: false },
    { id: uid(), projectId, name: "Em Revisão", key: "IN_REVIEW", color: "#8b5cf6", sortOrder: 3, isFinal: false },
    { id: uid(), projectId, name: "Concluído", key: "DONE", color: "#10b981", sortOrder: 4, isFinal: true },
  ];
  const s1 = statuses(p1), s2 = statuses(p2);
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
    workspaces: [{ id: wsId, name: "WORK+ Demo", type: "ORGANIZATION", role: "OWNER", isDefault: true, slug: "workplus-demo" }],
    organizations: [{ id: orgId, workspaceId: wsId, name: "WORK+ Demo" }],
    memberships: [
      { workspaceId: wsId, userId: ownerId, role: "OWNER", name:"Ana Owner", email:"owner@workplus.demo", status:"ACTIVE" },
      { workspaceId: wsId, userId: managerId, role: "MANAGER", name:"Carlos Gestor", email:"gestor@workplus.demo", status:"ACTIVE" },
      { workspaceId: wsId, userId: memberId, role: "MEMBER", name:"Marta Membro", email:"membro@workplus.demo", status:"ACTIVE" },
    ],
    projects: [
      { id: p1, workspaceId: wsId, organizationId: orgId, name: "Lançamento WORK+", description: "Projeto demo partilhado", type: "SHARED", visibility:"INTERNAL", status:"ACTIVE", priority:"HIGH", ownerUserId: ownerId, dueDate: null },
      { id: p2, workspaceId: wsId, organizationId: orgId, name: "Plano Pessoal", description: "Projeto pessoal demo", type: "PERSONAL", visibility:"PRIVATE", status:"ACTIVE", priority:"MEDIUM", ownerUserId: ownerId, dueDate: null },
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
      { id: uid(), userId: ownerId, type:"task.assigned", title:"Bem-vindo ao WORK+ (Demo)", body:"Está a usar o modo demo local (localStorage).", data:{}, readAt:null, createdAt: now() }
    ],
    invitations: [],
  };
}

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) { const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
  try { return JSON.parse(raw); } catch { const s = seed(); localStorage.setItem(KEY, JSON.stringify(s)); return s; }
}
function save(db: Any) { localStorage.setItem(KEY, JSON.stringify(db)); }
function me(db: Any) { return db.users.find((u:Any)=>u.id===db.currentUserId); }
function pub(u: Any) { if(!u) return null; const {password, ...p} = u; return p; }
function roleFor(db: Any, wsId: string, userId: string) { return db.memberships.find((m:Any)=>m.workspaceId===wsId && m.userId===userId)?.role ?? "MEMBER"; }
function canAssign(role: string, actorId: string, targetId: string) { if (actorId===targetId) return true; return ["OWNER","ADMIN","MANAGER"].includes(role); }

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
      db.memberships.push({ workspaceId: wsId, userId:id, role:"OWNER", name:body.name, email:body.email, status:"ACTIVE" });
    } else {
      const wsId=uid();
      db.workspaces.push({ id: wsId, name: `Workspace de ${body.name.split(" ")[0]}`, type:"PERSONAL", role:"OWNER", isDefault:true, slug: "pessoal-"+id.slice(0,6) });
      db.memberships.push({ workspaceId: wsId, userId:id, role:"OWNER", name:body.name, email:body.email, status:"ACTIVE" });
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
  if (seg[0]==="workspaces" && seg[2]==="members" && method==="GET") {
    const wsId=seg[1] ?? ""; return ok(db.memberships.filter((m:Any)=>m.workspaceId===wsId).map((m:Any)=>({ id:m.userId, name:m.name, email:m.email, role:m.role, status:m.status })));
  }
  if (seg[0]==="workspaces" && seg[2]==="invitations" && method==="GET") return ok(db.invitations.filter((i:Any)=>i.workspaceId===(seg[1]??"")));
  if (seg[0]==="workspaces" && seg[2]==="invitations" && method==="POST") { const inv={id:uid(), workspaceId:seg[1]??"", email:body.email, role:body.role, status:"PENDING"}; db.invitations.push(inv); save(db); return ok({ invitation: inv, devToken:"demo-token" }); }
  if (seg[0]==="workspaces" && seg[2]==="projects" && method==="GET") {
    const wsId=seg[1] ?? ""; return ok(db.projects.filter((pr:Any)=>pr.workspaceId===wsId && (pr.type!=="PERSONAL" || pr.ownerUserId===uidMe)));
  }
  if (seg[0]==="workspaces" && seg[2]==="projects" && method==="POST") {
    const wsId=seg[1] ?? ""; const role = roleFor(db,wsId,uidMe);
    if (body.type==="SHARED" && !["OWNER","ADMIN","MANAGER"].includes(role)) err("Apenas gestores/admin/owner podem criar projetos partilhados");
    const proj = { id:uid(), workspaceId:wsId, organizationId: db.organizations.find((o:Any)=>o.workspaceId===wsId)?.id ?? null, name:body.name, description:body.description||"", type:body.type||"PERSONAL", visibility: body.type==="PERSONAL"?"PRIVATE":"INTERNAL", status:"ACTIVE", priority: body.priority||"MEDIUM", ownerUserId:u.id, dueDate: body.dueDate||null };
    db.projects.push(proj);
    const sts = [
      { id: uid(), projectId: proj.id, name: "Backlog", key: "BACKLOG", color: "#6b7280", sortOrder: 0, isFinal: false },
      { id: uid(), projectId: proj.id, name: "A Fazer", key: "TODO", color: "#3b82f6", sortOrder: 1, isFinal: false },
      { id: uid(), projectId: proj.id, name: "Em Progresso", key: "IN_PROGRESS", color: "#f59e0b", sortOrder: 2, isFinal: false },
      { id: uid(), projectId: proj.id, name: "Em Revisão", key: "IN_REVIEW", color: "#8b5cf6", sortOrder: 3, isFinal: false },
      { id: uid(), projectId: proj.id, name: "Concluído", key: "DONE", color: "#10b981", sortOrder: 4, isFinal: true },
    ];
    db.statuses.push(...sts); save(db); return ok(proj);
  }
  if (seg[0]==="workspaces" && seg[2]==="my-tasks" && method==="GET") {
    return ok(db.tasks.filter((t:Any)=>t.workspaceId===seg[1] && t.assigneeUserId===u?.id).map((t:Any)=>({ ...t, isOverdue: !!t.dueDate && t.dueDate < today() && t.statusKey!=="DONE" && !t.completedAt })));
  }
  if (seg[0]==="workspaces" && seg[2]==="analytics" && method==="GET") {
    const wsId=seg[1]; const ts = db.tasks.filter((t:Any)=>t.workspaceId===wsId); const ps = db.projects.filter((p:Any)=>p.workspaceId===wsId);
    const overdue = (t:Any)=>!!t.dueDate && t.dueDate < today() && t.statusKey!=="DONE" && !t.completedAt;
    const mine = ts.filter((t:Any)=>t.assigneeUserId===u?.id);
    const total=ts.length, completed=ts.filter((t:Any)=>t.statusKey==="DONE"||t.completedAt).length;
    return ok({ totals:{projects:ps.length,tasks:total,completed,pending:ts.filter((t:Any)=>!(t.statusKey==="DONE"||t.completedAt)).length,inProgress:ts.filter((t:Any)=>t.statusKey==="IN_PROGRESS").length,overdue:ts.filter(overdue).length}, personal:{assigned:mine.length,completed:mine.filter((t:Any)=>t.statusKey==="DONE"||t.completedAt).length,pending:mine.filter((t:Any)=>!(t.statusKey==="DONE"||t.completedAt)).length,overdue:mine.filter(overdue).length,inProgress:mine.filter((t:Any)=>t.statusKey==="IN_PROGRESS").length}, rates:{completionRate: total?Math.round(completed/total*100):0, overdueRate: total?Math.round(ts.filter(overdue).length/total*100):0} });
  }
  // projects
  if (seg[0]==="projects" && seg.length===2 && method==="GET") {
    const pr = db.projects.find((x:Any)=>x.id===seg[1]); if(!pr) err("Projeto não encontrado");
    const sts = db.statuses.filter((s:Any)=>s.projectId===pr.id).sort((a:Any,b:Any)=>a.sortOrder-b.sortOrder);
    return ok({ project: pr, statuses: sts, myRole: roleFor(db,pr.workspaceId,u?.id), isMember:true });
  }
  if (seg[0]==="projects" && seg[2]==="tasks" && method==="GET") {
    const list = db.tasks.filter((t:Any)=>t.projectId===seg[1]).map((t:Any)=>{ const a=db.users.find((x:Any)=>x.id===t.assigneeUserId); return { ...t, isOverdue: !!t.dueDate && t.dueDate < today() && t.statusKey!=="DONE" && !t.completedAt, assignee: a?{id:a.id,name:a.name,email:a.email}:null }; });
    return ok(list);
  }
  if (seg[0]==="projects" && seg[2]==="tasks" && method==="POST") {
    const pr = db.projects.find((x:Any)=>x.id===seg[1]); if(!pr) err("Projeto não encontrado");
    const role = roleFor(db, pr.workspaceId, u.id);
    let assigneeUserId = body.assigneeUserId ?? null;
    if (assigneeUserId && !canAssign(role, u.id, assigneeUserId)) err("Membros só podem autoatribuir tarefas");
    const task = { id:uid(), workspaceId:pr.workspaceId, organizationId:pr.organizationId, projectId:pr.id, statusKey: body.statusKey||"TODO", title:body.title, description:body.description||"", priority:body.priority||"MEDIUM", creatorUserId:u.id, assigneeUserId, startDate:body.startDate||null, dueDate:body.dueDate||null, completedAt:null, createdAt:now(), updatedAt:now() };
    db.tasks.push(task); save(db); return ok({ ...task, isOverdue: !!task.dueDate && task.dueDate < today() });
  }
  // tasks
  if (seg[0]==="tasks" && seg.length===2 && method==="GET") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); const a=db.users.find((x:Any)=>x.id===t.assigneeUserId); return ok({ ...t, isOverdue: !!t.dueDate && t.dueDate < today() && t.statusKey!=="DONE" && !t.completedAt, assignee:a?{id:a.id,name:a.name,email:a.email}:null, comments:[], activity:[] }); }
  if (seg[0]==="tasks" && seg[2]==="transition" && method==="POST") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); t.statusKey=body.statusKey; t.completedAt = body.statusKey==="DONE" ? now() : null; t.updatedAt=now(); save(db); return ok({ ...t, isOverdue: !!t.dueDate && t.dueDate < today() && t.statusKey!=="DONE" && !t.completedAt }); }
  if (seg[0]==="tasks" && seg[2]==="self-assign" && method==="POST") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); t.assigneeUserId=u.id; t.updatedAt=now(); save(db); return ok(t); }
  if (seg[0]==="tasks" && seg[2]==="assign" && method==="POST") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); const role=roleFor(db,t.workspaceId,u.id); if(!canAssign(role,u.id,body.userId)) { const e:any=new Error("Não tem permissão para atribuir tarefas a outros utilizadores"); e.status=403; e.code="FORBIDDEN"; throw e; } t.assigneeUserId=body.userId; t.updatedAt=now(); save(db); return ok(t); }
  if (seg[0]==="tasks" && method==="PATCH") { const t=db.tasks.find((x:Any)=>x.id===seg[1]); if(!t) err("Tarefa não encontrada"); Object.assign(t, body, {updatedAt:now()}); save(db); return ok(t); }
  if (seg[0]==="tasks" && seg[2]==="comments") { return ok([]); }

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
  if (p==="/notifications" && method==="GET") return ok(db.notifications.filter((n:Any)=>n.userId===u?.id));
  if (seg[0]==="notifications" && seg[2]==="read") { const n=db.notifications.find((x:Any)=>x.id===seg[1]); if(n) n.readAt=now(); save(db); return ok({read:true}); }

  err(`Mock: rota não implementada ${method} ${p}`);
  return undefined as T;
}
