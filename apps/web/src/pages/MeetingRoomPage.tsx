import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Copy, Video, Shield, ArrowLeft } from "lucide-react";

type MeetingInfo = { code: string; title: string; description: string | null; scheduledAt: string | null };

export function MeetingRoomPage() {
  const { code = "" } = useParams();
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);
  const [copied, setCopied] = useState(false);
  const [meeting, setMeeting] = useState<MeetingInfo | null>(null);

  useEffect(() => {
    let alive = true;
    async function load() {
      try {
        const res = await fetch(`/api/v1/meetings/code/${encodeURIComponent(code)}`, { credentials: "include" });
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const json = await res.json();
          if (alive && json?.success && json.data) { setMeeting(json.data); return; }
        }
      } catch {}
      // front-only fallback: try localStorage mock db
      try {
        const raw = localStorage.getItem("workplus_demo_v1");
        if (raw) {
          const db = JSON.parse(raw);
          const m = (db.meetings || []).find((x: any) => x.code === code);
          if (alive && m) { setMeeting({ code: m.code, title: m.title, description: m.description, scheduledAt: m.scheduledAt }); return; }
        }
      } catch {}
      if (alive) setMeeting({ code, title: "Sala de reunião", description: "Entre na reunião pelo link. Não é necessário login.", scheduledAt: null });
    }
    void load();
    return () => { alive = false; };
  }, [code]);

  const room = `WORKPLUS-${code}`;
  const shareUrl = window.location.href;
  const jitsiUrl = `https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName="${encodeURIComponent(name || "Convidado WORK+")}"&config.prejoinPageEnabled=false`;

  async function copy() { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(()=>setCopied(false), 1500); } catch {} }
  useEffect(() => { document.title = `${meeting?.title || "Reunião"} | WORK+`; }, [meeting?.title]);

  return (
    <main className="min-h-screen bg-[#060b16] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-[12px] text-white/45 hover:text-white/80"><ArrowLeft size={14}/>WORK+</Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">{meeting?.title || "Sala de reunião"}</h1>
            <p className="mt-1 text-[13px] text-white/45">{meeting?.description || "Entre na reunião pelo link. Não é necessário login."}</p>
          </div>
          <button onClick={()=>void copy()} className="btn-outline"><Copy size={15}/>{copied ? "Copiado" : "Copiar link"}</button>
        </div>

        {!joined ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[420px_minmax(0,1fr)] items-start">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-300"><Video size={22}/></div>
              <h2 className="mt-4 text-lg font-semibold">Entrar na reunião</h2>
              <p className="mt-1 text-[13px] text-white/45">Sem login. Basta o link e o seu nome.</p>
              <label className="block mt-5"><span className="label">O seu nome</span><input className="input" value={name} onChange={(e)=>setName(e.target.value)} placeholder="Ex.: Ana Silva" /></label>
              <button onClick={()=>setJoined(true)} className="btn-primary w-full mt-4"><Video size={15}/>Entrar na sala</button>
              <div className="mt-4 flex items-start gap-2 text-[11px] text-white/35"><Shield size={14} className="mt-0.5 shrink-0" /><span>O link dá acesso a esta sala. Partilhe apenas com pessoas autorizadas.</span></div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top,_rgba(79,124,255,0.18),_transparent_60%),#0b1222] p-8 min-h-[320px] flex items-center justify-center">
              <div className="text-center max-w-md"><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.05] border border-white/10 text-white/50"><Video size={30}/></div><p className="mt-5 text-[14px] text-white/60">A sua sala WORK+ está pronta.</p><p className="mt-2 text-[12px] text-white/35">Ao entrar, o navegador pode pedir permissão para câmara e microfone.</p></div>
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl overflow-hidden border border-white/10 bg-black min-h-[72vh]">
            <iframe title={meeting?.title || "Reunião WORK+"} src={jitsiUrl} allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write" className="w-full min-h-[72vh]" style={{ border: 0 }} />
          </div>
        )}
      </div>
    </main>
  );
}
