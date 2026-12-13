import { useMemo } from "react";
import { usePrefs, type Lang } from "../stores/prefs";

type Bundle = { pt: Record<string, string>; en: Record<string, string> };

const modules = import.meta.glob<{ default: Bundle }>("./dict/*.ts", { eager: true });

const bundles = Object.values(modules).map((m) => m.default);

export const messages: Record<Lang, Record<string, string>> = {
  pt: Object.assign({}, ...bundles.map((b) => b.pt)),
  en: Object.assign({}, ...bundles.map((b) => b.en)),
};

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>) {
  const raw = messages[lang][key] ?? messages.pt[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, token: string) =>
    vars[token] !== undefined ? String(vars[token]) : `{${token}}`,
  );
}

export function useT() {
  const lang = usePrefs((s) => s.lang);
  return useMemo(
    () => ({
      lang,
      locale: lang === "pt" ? "pt-PT" : "en-GB",
      t: (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars),
    }),
    [lang],
  );
}
