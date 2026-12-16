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

  useEffect(() => { attachStream(); }, [permissionGranted, camOn, micOn, attachStream]);

  async function requestPermissions() {
    setPermissionError(null);
    setCheckingPerm(true);
    try {
      stopStream();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      streamRef.current = stream;
      stream.getAudioTracks().forEach((t) => (t.enabled = micOn));
      stream.getVideoTracks().forEach((t) => (t.enabled = camOn));
      setPermissionGranted(true);
      // ensure attachment after React paints the <video>
      requestAnimationFrame(() => attachStream());
      setTimeout(() => attachStream(), 120);
      setTimeout(() => attachStream(), 500);
    } catch (e: any) {
      stopStream();
      setPermissionGranted(false);
      const errName = e?.name || "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") setPermissionError("Permissão negada. Autorize a câmara e o microfone no navegador e tente novamente.");
      else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") setPermissionError("Nenhuma câmara ou microfone encontrado neste dispositivo.");
      else if (errName === "NotReadableError" || errName === "TrackStartError") setPermissionError("A câmara está a ser usada por outra aplicação. Feche outros apps e tente novamente.");
      else setPermissionError("Não foi possível aceder à câmara/microfone. Verifique as permissões do navegador.");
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
      attachStream();
    } else if (next) {
      try {
        const v = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
        const vt = v.getVideoTracks()[0];
        if (vt && streamRef.current) { streamRef.current.addTrack(vt); vt.enabled = true; attachStream(); }
      } catch {
        setPermissionError("Não foi possível ligar a câmara.");
      }
    }
  }

  function joinMeeting() {
    // Release local preview stream before Jitsi takes the devices.
    stopStream();
    setJoined(true);
  }

  const room = `WORKPLUS-${code}`;
  const shareUrl = `${window.location.origin}/meet/${code}`;
  const displayName = (inApp ? (user?.name || name) : name) || (isOwner ? "Organizador" : "Convidado WORK+");
  // Jitsi config via URL hash. Keep it simple; browser/Jitsi will prompt for device permissions.
  const jitsiUrl = `https://meet.jit.si/${encodeURIComponent(room)}#userInfo.displayName="${encodeURIComponent(displayName)}"&config.prejoinPageEnabled=false&config.startWithAudioMuted=${!micOn}&config.startWithVideoMuted=${!camOn}&config.disableDeepLinking=true`;

  async function copy() { try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(()=>setCopied(false), 1500); } catch {} }
  useEffect(() => { document.title = `${meeting?.title || "Reunião"} | WORK+`; }, [meeting?.title]);

  const guestLimit = meeting?.guest ? 4 : null;
  const canJoin = permissionGranted; // require real permission so camera works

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
          <p className="mt-1 text-[13px] text-white/45">{meeting?.description || (inApp ? "Sala pronta. Autorize câmara e microfone para entrar." : "Entre na reunião pelo link. Não é necessário login.")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={()=>void copy()} className="btn-outline"><Copy size={15}/>{copied ? "Copiado" : "Copiar link"}</button>
          {inApp && <a href={`/meet/${code}`} target="_blank" rel="noreferrer" className="btn-ghost"><ExternalLink size={15}/>Abrir noutra aba</a>}
        </div>
      </div>

      {!joined ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[440px_minmax(0,1fr)] items-start">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/15 text-brand-300"><Video size={22}/></div>
            <h2 className="mt-4 text-lg font-semibold">{inApp ? "Preparar câmara e microfone" : "Entrar na reunião"}</h2>
            <p className="mt-1 text-[13px] text-white/45">
              {inApp
                ? "Confirme a câmara e o microfone antes de entrar. O seu nome já vem da conta."
                : (isOwner ? "Você criou esta reunião. Confirme câmara/microfone para entrar." : "Sem login. Basta o seu nome e autorizar câmara/microfone.")}
            </p>

            {!inApp && (
              <label className="block mt-5"><span className="label">O seu nome</span><input className="input" value={name} onChange={(e)=>setName(e.target.value)} placeholder={isOwner ? "Organizador" : "Ex.: Ana Silva"} /></label>
            )}
            {inApp && (
              <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] px-3 py-2.5 text-[12px] text-white/60">A entrar como <span className="text-white/85 font-medium">{displayName}</span></div>
            )}

            <div className="mt-5 rounded-xl border border-white/[0.08] bg-white/[0.02] p-4">
              <div className="text-[12px] font-medium text-white/80">Câmara e microfone</div>
              <p className="mt-1 text-[11.5px] text-white/45">Autorize o acesso para a sua câmara aparecer na reunião.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" onClick={toggleMic} className={`btn-sm ${micOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{micOn ? <Mic size={14}/> : <MicOff size={14}/>}{micOn ? "Microfone ligado" : "Microfone desligado"}</button>
                <button type="button" onClick={()=>void toggleCam()} className={`btn-sm ${camOn ? "btn-outline" : "btn-ghost text-rose-300"}`}>{camOn ? <Camera size={14}/> : <CameraOff size={14}/>}{camOn ? "Câmara ligada" : "Câmara desligada"}</button>
              </div>
              <button type="button" onClick={()=>void requestPermissions()} disabled={checkingPerm} className="btn-primary w-full mt-3">
                {permissionGranted ? <><CheckCircle2 size={15}/>Permissões liberadas (testar novamente)</> : checkingPerm ? "A pedir permissão..." : "Liberar câmara e microfone"}
              </button>
              {permissionError && <div className="mt-3 rounded-lg border border-rose-400/20 bg-rose-500/[0.08] px-3 py-2 text-[11.5px] text-rose-200/90">{permissionError}</div>}
              {permissionGranted && <div className="mt-3 rounded-lg border border-emerald-400/20 bg-emerald-500/[0.08] px-3 py-2 text-[11.5px] text-emerald-200/90">Acesso autorizado. A sua câmara está pronta.</div>}
            </div>

            <button onClick={joinMeeting} disabled={!canJoin} className="btn-primary w-full mt-4 disabled:opacity-50 disabled:cursor-not-allowed"><Video size={15}/>Entrar na reunião</button>
            {!canJoin && <p className="mt-2 text-[11px] text-white/35">Autorize a câmara e o microfone antes de entrar.</p>}
            <div className="mt-4 flex items-start gap-2 text-[11px] text-white/35"><Shield size={14} className="mt-0.5 shrink-0" /><span>{inApp ? "A sala abre aqui dentro do WORK+." : `O link dá acesso a esta sala. ${guestLimit ? `Plano grátis: até ${guestLimit} participantes.` : "Partilhe apenas com pessoas autorizadas."}`}</span></div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_top,_rgba(79,124,255,0.18),_transparent_60%),#0b1222] p-4 min-h-[360px] flex items-center justify-center overflow-hidden">
            {permissionGranted ? (
              <div className="w-full">
                <video ref={videoRef} autoPlay playsInline muted onLoadedMetadata={(e) => { const v = e.currentTarget; const p = v.play(); if (p && typeof p.catch === "function") p.catch(() => undefined); }} className="w-full rounded-xl bg-black aspect-video object-cover" style={{ transform: "scaleX(-1)" }} />
                <p className="mt-3 text-center text-[12px] text-white/45">{camOn ? "Pré-visualização da sua câmara." : "Câmara desligada (o microfone pode continuar ativo)."} {micOn ? "Microfone pronto." : "Microfone desligado."}</p>
              </div>
            ) : (
              <div className="text-center max-w-md p-6">
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-white/[0.05] border border-white/10 text-white/50"><Video size={30}/></div>
                <p className="mt-5 text-[14px] text-white/60">A sua câmara aparecerá aqui após autorizar.</p>
                <p className="mt-2 text-[12px] text-white/35">Clique em “Liberar câmara e microfone” e permita o acesso no navegador.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-2xl overflow-hidden border border-white/10 bg-black min-h-[72vh]">
          <iframe
            title={meeting?.title || "Reunião WORK+"}
            src={jitsiUrl}
            allow="camera; microphone; fullscreen; display-capture; autoplay; clipboard-write; speaker-selection"
            allowFullScreen
            className="w-full min-h-[72vh]"
            style={{ border: 0 }}
          />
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
