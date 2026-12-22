"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { DICTIONARIES, type Dictionary, type Lang } from "@/lib/i18n";

/*
 * Wybrany język: najpierw ?lang=en / ?lang=pl w adresie (do linków i zrzutów ekranu),
 * potem zapis w przeglądarce (localStorage), domyślnie polski.
 * Działa bez serwera, więc także w statycznym demo na Netlify.
 */
const STORAGE_KEY = "rentcheck-lang";
const listeners = new Set<() => void>();

function readLang(): Lang {
  const fromUrl = new URLSearchParams(window.location.search).get("lang");
  if (fromUrl === "pl" || fromUrl === "en") return fromUrl;
  try {
    return localStorage.getItem(STORAGE_KEY) === "en" ? "en" : "pl";
  } catch {
    return "pl"; // np. tryb prywatny z zablokowanym localStorage
  }
}

function writeLang(lang: Lang) {
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* brak zapisu – wybór działa do odświeżenia strony */
  }
  // Usuwamy ?lang z adresu, żeby nie nadpisywał wyboru z przełącznika
  const url = new URL(window.location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.delete("lang");
    window.history.replaceState(null, "", url);
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

type LanguageContextValue = { lang: Lang; t: Dictionary; setLang: (lang: Lang) => void };

const LanguageContext = createContext<LanguageContextValue>({
  lang: "pl",
  t: DICTIONARIES.pl,
  setLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Serwer renderuje po polsku; w przeglądarce od razu podstawiamy zapisany język
  const lang = useSyncExternalStore(subscribe, readLang, () => "pl" as Lang);

  useEffect(() => {
    document.documentElement.lang = lang; // czytniki ekranu i tłumacz przeglądarki
    document.title = DICTIONARIES[lang].htmlTitle;
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, t: DICTIONARIES[lang], setLang: writeLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
