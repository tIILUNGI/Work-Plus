import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Download, Link2, PlugZap, ExternalLink, CheckCircle2 } from "lucide-react";
import { useAuthStore } from "../stores/auth";
import { api } from "../services/api";
import { Badge, Card, PageHeader, Modal } from "../components/ui";

type Task = { id: string; title: string; status: string; dueDate?: string | null; endDate?: string | null; startDate?: string | null; projectId?: string };
type Project = { id: string; name: string; startDate?: string | null; endDate?: string | null };

type CalEvent = { id: string; title: string; date: string; end?: string | null; kind: "task" | "project" | "personal"; meta?: string };

const STORE_KEY = "workplus_calendar_connections_v1";

function pad(n:number){ return String(n).padStart(2,"0"); }
function ymd(d: Date){ return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; }
function parseYmd(s?: string | null){ if(!s) return null; const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})/.exec(s); if(!m) return null; return new Date(Number(m[1]), Number(m[2])-1, Number(m[3])); }
function sameDay(a:Date,b:Date){ return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate(); }
function monthLabel(d:Date){ return d.toLocaleDateString(undefined,{month:"long", year:"numeric"}); }

function toIcsDate(dateStr:string){
  const d = parseYmd(dateStr); if(!d) return null;
  return `${d.getFullYear()}${pad(d.getMonth()+1)}${pad(d.getDate())}`;
}
function escapeIcs(s:string){ return s.replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/,/g,"\\,").replace(/;/g,"\\;"); }

function buildIcs(events: CalEvent[], calName="WORK+"){
  const lines = [
    "BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//WORK+//Calendar//PT","CALSCALE:GREGORIAN","METHOD:PUBLISH",`X-WR-CALNAME:${escapeIcs(calName)}`,
  ];
  for(const ev of events){
    const dt = toIcsDate(ev.date); if(!dt) continue;
    const endDate = parseYmd(ev.end || ev.date) || parseYmd(ev.date);
    if(!endDate) continue;
    endDate.setDate(endDate.getDate()+1);
    const dtEnd = `${endDate.getFullYear()}${pad(endDate.getMonth()+1)}${pad(endDate.getDate())}`;
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${escapeIcs(ev.id)}@workplus`);
    lines.push(`DTSTAMP:${toIcsDate(ymd(new Date()))}T000000Z`);
    lines.push(`DTSTART;VALUE=DATE:${dt}`);
    lines.push(`DTEND;VALUE=DATE:${dtEnd}`);
    lines.push(`SUMMARY:${escapeIcs(ev.title)}`);
    if(ev.meta) lines.push(`DESCRIPTION:${escapeIcs(ev.meta)}`);
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

function downloadText(name:string, content:string, type="text/calendar;charset=utf-8"){
  const blob = new Blob([content], {type});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href=url; a.download=name; a.click();
  URL.revokeObjectURL(url);
}

type Conn = { google: boolean; apple: boolean; outlook: boolean; icsUrl: string };
const defaultConn: Conn = { google:false, apple:false, outlook:false, icsUrl:"" };

export function CalendarPage() {
  const ws = useAuthStore((s) => s.workspaces.find((w) => w.isDefault) ?? s.workspaces[0]);
  const [month, setMonth] = useState(() => { const d=new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selected, setSelected] = useState<string>(ymd(new Date()));
  const [connectOpen, setConnectOpen] = useState<null | "google" | "apple" | "outlook" | "ics">(null);
  const [conn, setConn] = useState<Conn>(() => { try { return { ...defaultConn, ...(JSON.parse(localStorage.getItem(STORE_KEY)||"{}")) }; } catch { return defaultConn; } });
  const [icsUrlDraft, setIcsUrlDraft] = useState(conn.icsUrl);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => { localStorage.setItem(STORE_KEY, JSON.stringify(conn)); }, [conn]);

  useEffect(() => {
    if (!ws) return;
    let alive = true;
    (async () => {
      try {
        const p = await api.get<Project[]>(`/api/v1/workspaces/${ws.id}/projects`).catch(() => []);
        const projList = Array.isArray(p) ? p : [];
        let taskList: Task[] = [];
        // Try workspace tasks endpoint; fallback to per-project tasks.
        try {
          const t = await api.get<Task[]>(`/api/v1/workspaces/${ws.id}/tasks`);
          taskList = Array.isArray(t) ? t : [];
        } catch {
          const per = await Promise.all(projList.map((pr) => api.get<any[]>(`/api/v1/projects/${pr.id}/tasks`).catch(() => [])));
          taskList = per.flat().map((t: any) => ({ id: t.id, title: t.title, status: t.status || t.statusKey || "", dueDate: t.dueDate, endDate: t.endDate, startDate: t.startDate, projectId: t.projectId }));
        }
        if (!alive) return;
        setProjects(projList);
        setTasks(taskList);
      } catch { /* ignore */ }
    })();
    return () => { alive = false; };
  }, [ws?.id]);

  const events = useMemo<CalEvent[]>(() => {
    const out: CalEvent[] = [];
    for (const p of projects) {
      if (p.startDate) out.push({ id:`proj-start-${p.id}`, title:`Início: ${p.name}`, date:p.startDate.slice(0,10), kind:"project", meta:"Projeto" });
      if (p.endDate) out.push({ id:`proj-end-${p.id}`, title:`Fim: ${p.name}`, date:(p.startDate||p.endDate).slice(0,10), end:p.endDate.slice(0,10), kind:"project", meta:"Prazo do projeto" });
    }
    for (const t of tasks) {
      const date = (t.endDate || t.dueDate || t.startDate || "").slice(0,10);
      if (!date) continue;
      out.push({ id:`task-${t.id}`, title:t.title, date:(t.startDate||date).slice(0,10), end:(t.endDate||t.dueDate||date).slice(0,10), kind:"task", meta:`Tarefa · ${t.status || ""}` });
    }
    return out;
  }, [projects, tasks]);

  const days = useMemo(() => {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = new Date(first); start.setDate(first.getDate() - ((first.getDay()+6)%7)); // Monday start
    const cells: Date[] = [];
    for(let i=0;i<42;i++){ const d=new Date(start); d.setDate(start.getDate()+i); cells.push(d); }
    return cells;
  }, [month]);

  function eventsForDay(day: Date){
    const cur = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    return events.filter((ev) => {
      const a = parseYmd(ev.date); const b = parseYmd(ev.end || ev.date);
      if(!a) return false;
      const end = b || a;
      return cur >= new Date(a.getFullYear(),a.getMonth(),a.getDate()) && cur <= new Date(end.getFullYear(),end.getMonth(),end.getDate());
    });
  }

  const selectedEvents = useMemo(() => eventsForDay(parseYmd(selected) || new Date()), [selected, events]);

  function exportIcs(){
    const ics = buildIcs(events, `WORK+ ${ws?.name || "Calendário"}`);
    downloadText(`workplus-calendario-${ymd(new Date())}.ics`, ics);
    setNotice("Ficheiro .ics exportado. Pode importar no Google/Apple/Outlook.");
  }

  function confirmConnect(kind: "google"|"apple"|"outlook"|"ics"){
    if(kind === "ics") {
      setConn((c)=>({ ...c, icsUrl: icsUrlDraft.trim() }));
      setConnectOpen(null);
      setNotice(icsUrlDraft.trim() ? "Ligação de calendário pessoal (ICS) guardada." : "Ligação ICS removida.");
      return;
    }
    setConn((c)=>({ ...c, [kind]: true }));
    setConnectOpen(null);
    if(kind === "google") window.open("https://calendar.google.com/calendar/r/settings/addbyurl", "_blank", "noopener,noreferrer");
    if(kind === "apple") setNotice("No Apple Calendar: importe o ficheiro .ics exportado ou adicione uma subscrição de calendário (URL ICS).");
    if(kind === "outlook") window.open("https://outlook.office.com/calendar/addcalendar", "_blank", "noopener,noreferrer");
  }

  const weekDays = ["Seg","Ter","Qua","Qui","Sex","Sáb","Dom"];

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Planeamento"
        title="Calendário"
        subtitle="Veja os dias com atividade e até quando cada tarefa/projeto vai terminar. Conecte com Google, Apple ou calendário pessoal (ICS)."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" onClick={exportIcs}><Download size={15}/>Exportar .ics</button>
            <button className="btn-primary" onClick={()=>setConnectOpen("google")}><PlugZap size={15}/>Conectar calendário</button>
          </div>
        }
      />

      {notice && <div className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.07] px-4 py-3 text-[12.5px] text-emerald-200/90">{notice}</div>}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <button className="btn-ghost btn-sm" onClick={()=>setMonth(new Date(month.getFullYear(), month.getMonth()-1, 1))}><ChevronLeft size={16}/></button>
              <div className="min-w-[180px] text-center text-[14px] font-semibold text-white capitalize">{monthLabel(month)}</div>
              <button className="btn-ghost btn-sm" onClick={()=>setMonth(new Date(month.getFullYear(), month.getMonth()+1, 1))}><ChevronRight size={16}/></button>
            </div>
            <button className="btn-ghost btn-sm" onClick={()=>{ const d=new Date(); setMonth(new Date(d.getFullYear(),d.getMonth(),1)); setSelected(ymd(d)); }}>Hoje</button>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10.5px] text-white/35 mb-1.5">
            {weekDays.map((w)=><div key={w} className="py-2">{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((day) => {
              const inMonth = day.getMonth()===month.getMonth();
              const isToday = sameDay(day, new Date());
              const isSel = selected === ymd(day);
              const evs = eventsForDay(day);
              return (
                <button key={day.toISOString()} onClick={()=>setSelected(ymd(day))} className={`min-h-[92px] rounded-xl border p-2 text-left transition ${isSel?"border-brand-400/40 bg-brand-500/[0.10]":"border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.04]"} ${!inMonth?"opacity-45":""}`}>
                  <div className="flex items-center justify-between">
                    <span className={`text-[11px] ${isToday?"flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-white font-semibold":"text-white/60"}`}>{day.getDate()}</span>
                    {evs.length>0 && <span className="text-[9px] text-white/30">{evs.length}</span>}
                  </div>
                  <div className="mt-2 space-y-1">
                    {evs.slice(0,2).map((ev)=> (
                      <div key={ev.id} className={`truncate rounded px-1.5 py-0.5 text-[9px] ${ev.kind==="project"?"bg-violet-500/15 text-violet-200":"bg-brand-500/15 text-brand-200"}`}>{ev.title}</div>
                    ))}
                    {evs.length>2 && <div className="text-[9px] text-white/30">+{evs.length-2} mais</div>}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2"><CalendarDays size={16} className="text-brand-300"/><h3 className="text-[14px] font-semibold text-white">Atividades do dia</h3></div>
            <p className="mt-1 text-[11.5px] text-white/40">{parseYmd(selected)?.toLocaleDateString(undefined,{weekday:"long", day:"2-digit", month:"long", year:"numeric"})}</p>
            <div className="mt-4 space-y-2">
              {selectedEvents.length===0 ? <div className="rounded-xl border border-dashed border-white/10 px-3 py-6 text-center text-[12px] text-white/35">Sem atividades neste dia.</div> :
                selectedEvents.map((ev)=> (
                  <div key={ev.id} className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <Badge tone={ev.kind==="project"?"violet":"blue"}>{ev.kind==="project"?"Projeto":"Tarefa"}</Badge>
                      <span className="text-[10px] text-white/35">{ev.end && ev.end!==ev.date ? `${ev.date} → ${ev.end}` : ev.date}</span>
                    </div>
                    <div className="mt-1.5 text-[12.5px] text-white/85">{ev.title}</div>
                    {ev.meta && <div className="mt-0.5 text-[10.5px] text-white/35">{ev.meta}</div>}
                  </div>
                ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2"><PlugZap size={16} className="text-brand-300"/><h3 className="text-[14px] font-semibold text-white">Conectar calendário</h3></div>
            <p className="mt-1 text-[11.5px] text-white/40">Escolha onde quer ver/ligar as suas atividades.</p>
            <div className="mt-4 space-y-2">
              {([
                ["google","Google Calendar","Recomendado"],
                ["apple","Apple Calendar","iPhone/Mac"],
                ["outlook","Outlook / Microsoft","Trabalho"],
                ["ics","Calendário pessoal (ICS)","URL / importar"],
              ] as const).map(([k,label,sub]) => (
                <button key={k} onClick={()=>{ setConnectOpen(k); setIcsUrlDraft(conn.icsUrl); }} className="flex w-full items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-3 text-left hover:bg-white/[0.04] transition">
                  <div>
                    <div className="text-[12.5px] text-white/85">{label}</div>
                    <div className="text-[10.5px] text-white/35">{sub}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(k!=="ics" ? (conn as any)[k] : !!conn.icsUrl) && <CheckCircle2 size={14} className="text-emerald-400" />}
                    <Link2 size={14} className="text-white/30" />
                  </div>
                </button>
              ))}
            </div>
            <p className="mt-3 text-[10.5px] text-white/30">A conexão pede confirmação. Pode exportar o .ics e importar no seu calendário.</p>
          </Card>
        </div>
      </div>

      <Modal open={!!connectOpen} onClose={()=>setConnectOpen(null)} title="Conectar calendário" description="Confirme a ligação. O WORK+ só exporta/partilha os dados que você autorizar.">
        <div className="space-y-4">
          {connectOpen === "google" && (
            <div className="space-y-3">
              <p className="text-[13px] text-white/65">Conectar com Google Calendar para acompanhar atividades e prazos.</p>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-[11.5px] text-white/50">Como funciona: exporte o ficheiro .ics do WORK+ ou use "Adicionar por URL" no Google Calendar. (OAuth direto pode ser ativado pelo administrador com credenciais Google.)</div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={()=>confirmConnect("google")}><ExternalLink size={14}/>Abrir Google Calendar</button>
                <button className="btn-outline" onClick={exportIcs}><Download size={14}/>Baixar .ics</button>
              </div>
            </div>
          )}
          {connectOpen === "apple" && (
            <div className="space-y-3">
              <p className="text-[13px] text-white/65">Conectar com Apple Calendar (iPhone/Mac).</p>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-[11.5px] text-white/50">No iPhone/Mac: importe o ficheiro .ics ou adicione uma subscrição de calendário. O WORK+ gera o .ics com as suas atividades e prazos.</div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={()=>confirmConnect("apple")}><CheckCircle2 size={14}/>Confirmar</button>
                <button className="btn-outline" onClick={exportIcs}><Download size={14}/>Baixar .ics</button>
              </div>
            </div>
          )}
          {connectOpen === "outlook" && (
            <div className="space-y-3">
              <p className="text-[13px] text-white/65">Conectar com Outlook / Microsoft 365.</p>
              <div className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-[11.5px] text-white/50">Abra o Outlook e adicione um calendário por URL/ficheiro .ics exportado pelo WORK+.</div>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={()=>confirmConnect("outlook")}><ExternalLink size={14}/>Abrir Outlook</button>
                <button className="btn-outline" onClick={exportIcs}><Download size={14}/>Baixar .ics</button>
              </div>
            </div>
          )}
          {connectOpen === "ics" && (
            <div className="space-y-3">
              <p className="text-[13px] text-white/65">Ligar um calendário pessoal por URL ICS (Google/Apple/Outlook ou outro).</p>
              <label className="block"><span className="label">URL do calendário (.ics)</span><input className="input" value={icsUrlDraft} onChange={(e)=>setIcsUrlDraft(e.target.value)} placeholder="https://.../calendar.ics" /></label>
              <div className="flex flex-wrap gap-2">
                <button className="btn-primary" onClick={()=>confirmConnect("ics")}><CheckCircle2 size={14}/>Guardar ligação</button>
                <button className="btn-outline" onClick={exportIcs}><Download size={14}/>Exportar .ics do WORK+</button>
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
