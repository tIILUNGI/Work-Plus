import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Copy, Video, Shield, ArrowLeft, Mic, MicOff, Camera, CameraOff, CheckCircle2 } from "lucide-react";

type MeetingInfo = { code: string; title: string; description: string | null; scheduledAt: string | null; guest?: boolean };

export function MeetingRoomPage() {
  const { code = "" } = useParams();
  const [name, setName] = useState("");
  const [joined, setJoined] = useState(false);
  const [copied, setCopied] = useState(false);
  const [meeting, setMeeting] = useState<MeetingInfo | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [checkingPerm, setCheckingPerm] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isOwner = typeof window !== "undefined" && localStorage.getItem(`workplus_meeting_owner_${code}`) === "1";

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
      try {
        const raw = localStorage.getItem("workplus_demo_v1");
        if (raw) {
          const db = JSON.parse(raw);
          const m = (db.meetings || []).find((x: any) => x.code === code);
          if (alive && m) { setMeeting({ code: m.code, title: m.title, description: m.description, scheduledAt: m.scheduledAt, guest: !!m.guest }); return; }
        }
      } catch {}
      try {
        const raw = localStorage.getItem("workplus_guest_meetings_v1");
        if (raw) {
          const list = JSON.parse(raw);
          const m = (list || []).find((x: any) => x.code === code);
          if (alive && m) { setMeeting({ code: m.code, title: m.title, description: m.description, scheduledAt: m.scheduledAt, guest: true }); return; }
        }
      } catch {}
      if (alive) setMeeting({ code, title: "Sala de reunião", description: "Entre na reunião pelo link. Não é necessário login.", scheduledAt: null });
    }
    void load();
    return () => { alive = false; };
  }, [code]);

  function stopStream() { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
  useEffect(() => () => stopStream(), []);

  async function requestPermissions() {
    setPermissionError(null);
    setCheckingPerm(true);
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({ video: camOn, audio: micOn });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play().catch(() => undefined); }
      setPermissionGranted(true);
    } catch (e: any) {
      setPermissionGranted(false);
      setPermissionError(e?.name === "NotAllowedError" ? "Permissão negada. Autorize a câmara e o microfone no navegador." : "Não foi possível aceder à câmara/microfone. Verifique as permissões do dispositivo.");
    } finally {
      setCheckingPerm(false);
    }
  }

  async function toggleMic() {
    const next = !micOn; setMicOn(next);
    if (streamRef.current) { streamRef.current.getAudioTracks().forEach((t) => (t.enabled = next)); }
  }
  async function toggleCam() {
    const next = !camOn; setCamOn(next);
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach((t) => (t.enabled = next));
      if (next && videoRef.current) await videoRef.current.play().catch(() => undefined);
    }
  }

  function joinMeeting() {
    // keep stream? Jitsi will request again in iframe; we release local preview to avoid conflicts
    stopStream();
    setJoined(true);
  }

  const room = `WORKPLUS-${code}`;
  const shareUrl = window.location.href;
  const displayName = name || (isOwner ? "Organizador" : "Convidado WORK+");
  const jitsiUrl = `https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName="${encodeURIComponent(displayName)}"&config.prejoinPageEnabled=false&config.startWithAudioMuted=${!micOn}&config.startWithVideoMuted=${!camOn}`;

  async function copy() { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(()=>setCopied(false), 1500); } catch {} }
  useEffect(() => { document.title = `${meeting?.title || "Reunião"} | WORK+`; }, [meeting?.title]);

  const guestLimit = meeting?.guest ? 4 : null;

  return (
    <main className="min-h-screen bg-[#060b16] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-[12px] text-white/45 hover:text-white/80"><ArrowLeft size={14}/>WORK+</Link>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight">{meeting?.title || "Sala de reunião"}</h1>
              {isOwner && <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-medium text-emerald-300">Organizador</span>}
              {guestLimit && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-medium text-amber-300">Plano grátis · até {guestLimit} pessoas</span>}
            </div>
            <p className="mt-1 text-[13px] text-white/45">{meeting?.description || "Entre na reunião pelo link. Não é necessário login."}</p>
          </div>
          <button onClick={()=>void copy()} className="btn-outline"><Copy size={15}/>{copied ? "Copiado" : "Copiar link"}</button>
        </div>

        {!joined ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)] items-start">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-300"><Video size={22}/></div>
              <h2 className="mt-4 text-lg font-semibold">Entrar na reunião</h2>
              <p className="mt-1 text-[13px] text-white/45">{isOwner ? "Você criou esta reunião. Pode entrar diretamente." : "Sem login. Basta o link e o seu nome."}</p>

              <label className="block mt-5"><span className="label">O seu nome</span><input className="input" value={name} onChange={(e)=>setName(e.target.value)} placeholder={isOwner ? "Organizador" : "Ex.: Ana Silva"} /></label>

              <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
                <div className="text-[12px] font-medium text-white/80">Permissões do dispositivo</div>
                <p className="mt-1 text-[11.5px] text-white/45">Antes de entrar, autorize a câmara e o microfone para aparecer na reunião.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={()=>void toggleMic()} className={`btn-sm ${micOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{micOn ? <Mic size={14}/> : <MicOff size={14}/>}{micOn ? "Microfone ligado" : "Microfone desligado"}</button>
                  <button type="button" onClick={()=>void toggleCam()} className={`btn-sm ${camOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{camOn ? <Camera size={14}/> : <CameraOff size={14}/>}{camOn ? "Câmara ligada" : "Câmara desligada"}</button>
                </div>
                <button type="button" onClick={()=>void requestPermissions()} disabled={checkingPerm} className="btn-primary w-full mt-3">
                  {permissionGranted ? <><CheckCircle2 size={15}/>Permissões liberadas (testar novamente)</> : checkingPerm ? "A pedir permissão..." : "Liberar câmara e microfone"}
                </button>
                {permissionError && <div className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/[0.08] px-3 py-2 text-[11.5px] text-rose-200/90">{permissionError}</div>}
                {permissionGranted && <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/[0.08] px-3 py-2 text-[11.5px] text-emerald-200/90">Acesso autorizado. Pode entrar na sala.</div>}
              </div>

              <button onClick={joinMeeting} disabled={!permissionGranted && !isOwner} className="btn-primary w-full mt-4 disabled:opacity-50 disabled:cursor-not-allowed"><Video size={15}/>{isOwner ? "Entrar como organizador" : "Entrar na sala"}</button>
              {!permissionGranted && !isOwner && <p className="mt-2 text-[11px] text-white/35">Autorize câmara/microfone antes de entrar.</p>}
              {isOwner && !permissionGranted && <p className="mt-2 text-[11px] text-white/35">Como organizador pode entrar direto, mas recomendamos liberar câmara/microfone antes.</p>}

              <div className="mt-4 flex items-start gap-2 text-[11px] text-white/35"><Shield size={14} className="mt-0.5 shrink-0" /><span>O link dá acesso a esta sala. {guestLimit ? `Plano grátis: até ${guestLimit} participantes.` : "Partilhe apenas com pessoas autorizadas."}</span></div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top,_rgba(79,124,255,0.18),_transparent_60%),#0b1222] p-4 min-h-[360px] flex items-center justify-center overflow-hidden">
              {permissionGranted ? (
                <div className="w-full">
                  <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-xl bg-black aspect-video object-cover" />
                  <p className="mt-3 text-center text-[12px] text-white/45">Pré-visualização da sua câmara. Ao entrar, a sala usará as permissões.</p>
                </div>
              ) : (
                <div className="text-center max-w-md p-6">
                  <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.05] border border-white/10 text-white/50"><Video size={30}/></div>
                  <p className="mt-5 text-[14px] text-white/60">A sua câmara aparecerá aqui após liberar a permissão.</p>
                  <p className="mt-2 text-[12px] text-white/35">O navegador vai pedir autorização de câmara e microfone.</p>
                </div>
              )}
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
