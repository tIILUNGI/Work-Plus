import { useEffect, useState } from "react";
import { Copy, ExternalLink, Plus, Trash2, Video, Link2 } from "lucide-react";
import { Badge, Card, EmptyState, Modal, PageHeader, cn } from "../components/ui";

type Meeting = { id: string; code: string; title: string; description: string; scheduledAt: string | null; createdAt: string };
const KEY = "workplus_meetings_v1";
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const code = () => Math.random().toString(36).slice(2, 8) + "-" + Math.random().toString(36).slice(2, 6);
const now = () => new Date().toISOString();
function load(): Meeting[] { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; } }
function save(items: Meeting[]) { localStorage.setItem(KEY, JSON.stringify(items)); }

export function MeetingsPage() {
  const [items, setItems] = useState<Meeting[]>(() => load());
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => { save(items); }, [items]);

  function create() {
    if (!title.trim()) return;
    const m: Meeting = { id: uid(), code: code(), title: title.trim(), description: description.trim(), scheduledAt: scheduledAt || null, createdAt: now() };
    setItems((prev) => [m, ...prev]);
    setTitle(""); setDescription(""); setScheduledAt(""); setOpen(false);
  }
  function remove(id: string) { setItems((prev) => prev.filter((m) => m.id !== id)); }
  function linkFor(m: Meeting) { return `${window.location.origin}/meet/${m.code}`; }
  async function copy(m: Meeting) {
    try { await navigator.clipboard.writeText(linkFor(m)); setCopied(m.id); setTimeout(()=>setCopied(null), 1500); } catch {}
  }

  return (
    <div className="space-y-6">
      <PageHeader
        kicker="Colaboração"
        title="Reuniões"
        subtitle="Crie uma sala de reunião e partilhe o link. Qualquer pessoa com o link pode entrar, sem precisar de login."
        actions={<button className="btn-primary" onClick={()=>setOpen(true)}><Plus size={15}/>Nova reunião</button>}
      />

      {items.length === 0 ? (
        <EmptyState title="Sem reuniões" description="Crie uma reunião para gerar um link partilhável e entrar numa sala de vídeo." action={<button className="btn-primary" onClick={()=>setOpen(true)}><Plus size={15}/>Criar reunião</button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/15 text-brand-300"><Video size={18}/></span>
                    <Badge tone="green" dot>Link pronto</Badge>
                  </div>
                  <h3 className="mt-3 truncate text-[15px] font-semibold text-white">{m.title}</h3>
                  <p className="mt-1 line-clamp-2 text-[12px] text-white/45">{m.description || "Sala de reunião WORK+ pronta para partilhar."}</p>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <div className="flex items-center gap-2 text-[11px] text-white/35"><Link2 size={12}/>Link de acesso (sem login)</div>
                <div className="mt-1 truncate text-[12px] text-white/70">{linkFor(m)}</div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href={`/meet/${m.code}`} target="_blank" rel="noreferrer" className="btn-primary btn-sm"><ExternalLink size={14}/>Entrar</a>
                <button onClick={()=>void copy(m)} className="btn-outline btn-sm"><Copy size={14}/>{copied===m.id?"Copiado":"Copiar link"}</button>
                <button onClick={()=>remove(m.id)} className="btn-ghost btn-sm text-rose-300"><Trash2 size={14}/></button>
              </div>
              {m.scheduledAt && <div className="mt-3 text-[10.5px] text-white/30">Agendada: {new Date(m.scheduledAt).toLocaleString()}</div>}
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={()=>setOpen(false)} title="Nova reunião" description="Crie uma sala e partilhe o link com qualquer pessoa." footer={<><button className="btn-ghost" onClick={()=>setOpen(false)}>Cancelar</button><button className="btn-primary" onClick={create}>Criar reunião</button></>}>
        <div className="space-y-4">
          <label className="block"><span className="label">Título</span><input className="input" value={title} onChange={(e)=>setTitle(e.target.value)} placeholder="Ex.: Reunião com cliente" /></label>
          <label className="block"><span className="label">Data/hora (opcional)</span><input className="input" type="datetime-local" value={scheduledAt} onChange={(e)=>setScheduledAt(e.target.value)} /></label>
          <label className="block"><span className="label">Descrição (opcional)</span><textarea className="input min-h-[90px]" value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="Pauta ou contexto..." /></label>
        </div>
      </Modal>
    </div>
  );
}
