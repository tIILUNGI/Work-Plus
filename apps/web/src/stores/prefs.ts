import { create } from "zustand";

export type Lang = "pt" | "en";
export type Theme = "dark" | "light";

const LANG_KEY = "workplus_lang";
const THEME_KEY = "workplus_theme";

function read<T extends string>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v === "pt" || v === "en" || v === "dark" || v === "light" ? (v as T) : fallback;
  } catch {
    return fallback;
  }
}

type PrefsState = {
  lang: Lang;
  theme: Theme;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
};

export const usePrefs = create<PrefsState>((set, get) => ({
  lang: read<Lang>(LANG_KEY, "pt"),
  theme: read<Theme>(THEME_KEY, "dark"),
  setLang: (lang) => {
    try {
      localStorage.setItem(LANG_KEY, lang);
      document.documentElement.lang = lang;
    } catch {
      /* storage indisponível */
    }
    set({ lang });
  },
  setTheme: (theme) => {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* storage indisponível */
    }
    set({ theme });
  },
  toggleTheme: () => get().setTheme(get().theme === "dark" ? "light" : "dark"),
}));

export function localeFor(lang: Lang) {
  return lang === "pt" ? "pt-PT" : "en-GB";
}
