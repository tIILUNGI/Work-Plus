import { useEffect, useRef, useState, useCallback } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { Copy, Video, Shield, ArrowLeft, Mic, MicOff, Camera, CameraOff, CheckCircle2, ExternalLink } from "lucide-react";
import { useAuthStore } from "../stores/auth";

type MeetingInfo = { code: string; title: string; description: string | null; scheduledAt: string | null; guest?: boolean };

export function MeetingRoomPage() {
  const { code = "" } = useParams();
  const location = useLocation();
  const inApp = location.pathname.startsWith("/app/");
  const user = useAuthStore((s) => s.user);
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
    if (inApp && user?.name) setName(user.name);
  }, [inApp, user?.name]);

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

  // Inside app: one-click direct entry (keeps user gesture for camera/mic). No name/permission gate.
  function stopStream() { streamRef.current?.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
  useEffect(() => () => stopStream(), []);

  const attachStream = useCallback(() => {
    const v = videoRef.current;
    const s = streamRef.current;
    if (v && s) {
      if (v.srcObject !== s) v.srcObject = s;
      v.muted = true;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => undefined);
    }
  }, []);

  // Attach stream to video after render / when toggles change
  useEffect(() => {
    attachStream();
  }, [permissionGranted, camOn, attachStream]);

  async function requestPermissions() {
    setPermissionError(null);
    setCheckingPerm(true);
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: true });
      streamRef.current = stream;
      stream.getAudioTracks().forEach((t) => (t.enabled = micOn));
      stream.getVideoTracks().forEach((t) => (t.enabled = camOn));
      setPermissionGranted(true);
      // attach after state render; also try now in case element already exists
      requestAnimationFrame(() => attachStream());
      setTimeout(() => attachStream(), 150);
    } catch (e: any) {
      stopStream();
      setPermissionGranted(false);
      const name = e?.name || "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") setPermissionError("Permissão negada. Autorize a câmara e o microfone no navegador.");
      else if (name === "NotFoundError" || name === "DevicesNotFoundError") setPermissionError("Nenhuma câmara/microfone encontrado. Ligue um dispositivo e tente novamente.");
      else setPermissionError("Não foi possível aceder à câmara/microfone. Verifique as permissões do dispositivo/navegador.");
    } finally {
      setCheckingPerm(false);
    }
  }

  function toggleMic() {
    const next = !micOn; setMicOn(next);
    if (streamRef.current) streamRef.current.getAudioTracks().forEach((t) => (t.enabled = next));
  }
  async function toggleCam() {
    const next = !camOn; setCamOn(next);
    if (!streamRef.current) return;
    const tracks = streamRef.current.getVideoTracks();
    if (tracks.length > 0) {
      tracks.forEach((t) => (t.enabled = next));
    } else if (next) {
      try {
        const v = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        const vt = v.getVideoTracks()[0];
        if (vt) { streamRef.current.addTrack(vt); setPermissionGranted(true); requestAnimationFrame(() => attachStream()); }
      } catch {
        setPermissionError("Não foi possível ligar a câmara.");
      }
    }
    attachStream();
  }

  function joinMeeting() {
    // release local preview so Jitsi can use the devices
    stopStream();
    setJoined(true);
  }

  const room = `WORKPLUS-${code}`;
  const shareUrl = `${window.location.origin}/meet/${code}`;
  const displayName = name || (inApp && user?.name ? user.name : (isOwner ? "Organizador" : "Convidado WORK+"));
  // In-app: open directly (no prejoin). Public: also no prejoin since we already did our own gate.
  const jitsiUrl = `https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName="${encodeURIComponent(displayName)}"&config.prejoinPageEnabled=false&config.prejoinConfig.enabled=false&config.startWithAudioMuted=${!micOn}&config.startWithVideoMuted=${!camOn}&config.disableDeepLinking=true`;

  async function copy() { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(()=>setCopied(false), 1500); } catch {} }
  useEffect(() => { document.title = `${meeting?.title || "Reunião"} | WORK+`; }, [meeting?.title]);

  const guestLimit = meeting?.guest ? 4 : null;

  const content = (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          {!inApp && <Link to="/" className="inline-flex items-center gap-2 text-[12px] text-white/45 hover:text-white/80"><ArrowLeft size={14}/>WORK+</Link>}
          <div className={`${inApp ? "" : "mt-2"} flex flex-wrap items-center gap-2`}>
            <h1 className={`${inApp ? "text-xl" : "text-2xl"} font-semibold tracking-tight text-white`}>{meeting?.title || "Sala de reunião"}</h1>
            {isOwner && <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-medium text-emerald-300">Organizador</span>}
            {guestLimit && <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-[10px] font-medium text-amber-300">Plano grátis · até {guestLimit} pessoas</span>}
            {inApp && <span className="rounded-full bg-brand-500/15 px-2.5 py-1 text-[10px] font-medium text-brand-300">Dentro do WORK+</span>}
          </div>
          <p className="mt-1 text-[13px] text-white/45">{meeting?.description || "Entre na reunião pelo link. Não é necessário login."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={()=>void copy()} className="btn-outline"><Copy size={15}/>{copied ? "Copiado" : "Copiar link"}</button>
          {inApp && <a href={`/meet/${code}`} target="_blank" rel="noreferrer" className="btn-ghost"><ExternalLink size={15}/>Abrir noutra aba</a>}
        </div>
      </div>

      {!joined ? (
        inApp ? (
          <div className="mt-8 max-w-xl rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-300"><Video size={22}/></div>
            <h2 className="mt-4 text-lg font-semibold">Pronto para entrar</h2>
            <p className="mt-1 text-[13px] text-white/45">A reunião abre aqui mesmo no WORK+. Ao entrar, o navegador pode pedir permissão de câmara e microfone.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={toggleMic} className={`btn-sm ${micOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{micOn ? <Mic size={14}/> : <MicOff size={14}/>}{micOn ? "Microfone ligado" : "Microfone desligado"}</button>
              <button type="button" onClick={()=>void toggleCam()} className={`btn-sm ${camOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{camOn ? <Camera size={14}/> : <CameraOff size={14}/>}{camOn ? "Câmara ligada" : "Câmara desligada"}</button>
            </div>
            <button onClick={joinMeeting} autoFocus className="btn-primary w-full mt-5"><Video size={15}/>Entrar na reunião</button>
            <p className="mt-3 text-[11px] text-white/35">A entrar como <span className="text-white/60">{displayName}</span>. Use “Abrir noutra aba” se preferir.</p>
          </div>
        ) : (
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
                <button type="button" onClick={toggleMic} className={`btn-sm ${micOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{micOn ? <Mic size={14}/> : <MicOff size={14}/>}{micOn ? "Microfone ligado" : "Microfone desligado"}</button>
                <button type="button" onClick={()=>void toggleCam()} className={`btn-sm ${camOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{camOn ? <Camera size={14}/> : <CameraOff size={14}/>}{camOn ? "Câmara ligada" : "Câmara desligada"}</button>
              </div>
              <button type="button" onClick={()=>void requestPermissions()} disabled={checkingPerm} className="btn-primary w-full mt-3">
                {permissionGranted ? <><CheckCircle2 size={15}/>Permissões liberadas (testar novamente)</> : checkingPerm ? "A pedir permissão..." : "Liberar câmara e microfone"}
              </button>
              {permissionError && <div className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/[0.08] px-3 py-2 text-[11.5px] text-rose-200/90">{permissionError}</div>}
              {permissionGranted && <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/[0.08] px-3 py-2 text-[11.5px] text-emerald-200/90">Acesso autorizado. Pode entrar na sala.</div>}
            </div>
            <button onClick={joinMeeting} className="btn-primary w-full mt-4"><Video size={15}/>{isOwner ? "Entrar como organizador" : "Entrar na sala"}</button>
            <p className="mt-2 text-[11px] text-white/35">Ao entrar, o navegador/Jitsi vai pedir permissão de câmara e microfone. O teste acima é opcional para confirmar o dispositivo.</p>
            <div className="mt-4 flex items-start gap-2 text-[11px] text-white/35"><Shield size={14} className="mt-0.5 shrink-0" /><span>O link dá acesso a esta sala. {guestLimit ? `Plano grátis: até ${guestLimit} participantes.` : "Partilhe apenas com pessoas autorizadas."}</span></div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top,_rgba(79,124,255,0.18),_transparent_60%),#0b1222] p-4 min-h-[360px] flex items-center justify-center overflow-hidden">
            {permissionGranted ? (
              <div className="w-full">
                <video ref={videoRef} autoPlay playsInline muted className="w-full rounded-xl bg-black aspect-video object-cover" style={{ transform: "scaleX(-1)" }} />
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
        )      ) : (
        <div className="mt-6 rounded-2xl overflow-hidden border border-white/10 bg-black min-h-[72vh]">
          <iframe title={meeting?.title || "Reunião WORK+"} src={jitsiUrl} allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write; speaker-selection" className="w-full min-h-[72vh]" style={{ border: 0 }} />
        </div>
      )}
    </>
  );

  if (inApp) {
    return <div className="space-y-4">{content}</div>;
  }

  return (
    <main className="min-h-screen bg-[#060b16] text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6">{content}</div>
    </main>
  );
}

