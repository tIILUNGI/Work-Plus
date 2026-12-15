import { useEffect, useState } from "react";

const KEY = "workplus_cookie_consent_v1";
const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined;

type Consent = "accepted" | "rejected";

function getConsent(): Consent | null {
  try {
    const v = localStorage.getItem(KEY);
    return v === "accepted" || v === "rejected" ? v : null;
  } catch {
    return null;
  }
}

function setConsent(v: Consent) {
  try { localStorage.setItem(KEY, v); } catch { /* ignore */ }
}

function loadGA(id: string) {
  if (!id || typeof document === "undefined") return;
  if (document.querySelector(`script[data-ga-id="${id}"]`)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  s.dataset.gaId = id;
  document.head.appendChild(s);
  const inline = document.createElement("script");
  inline.dataset.gaId = id;
  inline.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}',{anonymize_ip:true});`;
  document.head.appendChild(inline);
}

export function CookieConsent() {
  const [consent, setConsentState] = useState<Consent | null>(() => getConsent());
  const [open, setOpen] = useState(() => getConsent() === null);

  useEffect(() => {
    if (consent === "accepted" && GA_ID) loadGA(GA_ID);
  }, [consent]);

  function accept() {
    setConsent("accepted");
    setConsentState("accepted");
    setOpen(false);
  }
  function reject() {
    setConsent("rejected");
    setConsentState("rejected");
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-[100] p-4 sm:p-6">
      <div className="mx-auto max-w-4xl rounded-2xl border border-white/10 bg-[#0b1222]/95 backdrop-blur-xl shadow-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <p className="text-[13px] font-semibold text-white">Cookies e privacidade (LGPD)</p>
            <p className="mt-1.5 text-[12px] leading-relaxed text-white/60">
              Usamos cookies essenciais para o funcionamento do site. Com a sua permissão, também usamos cookies de análise (Google Analytics) para melhorar a experiência. Pode aceitar ou recusar os cookies de análise. As chaves e segredos permanecem no servidor.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button onClick={reject} className="btn-ghost">Recusar</button>
            <button onClick={accept} className="btn-primary">Aceitar</button>
          </div>
        </div>
      </div>
    </div>
  );
}
