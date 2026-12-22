"use client";

import { formatDate, type Lang } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

const LANGS: Lang[] = ["pl", "en"];

export default function Nav({ today = null, isDemo = false }: { today?: string | null; isDemo?: boolean }) {
  const { lang, t, setLang } = useLanguage();

  return (
    <nav className="nav">
      <div className="nav__inner">
        <a className="nav__logo" href="#top">
          RENTCHECK<sup>®</sup>
        </a>
        <div className="nav__right">
          {/* Przełącznik języka */}
          <div className="lang-switch" role="group" aria-label={t.langSwitch}>
            {LANGS.map((code) => (
              <button
                key={code}
                type="button"
                className={`lang-switch__btn ${lang === code ? "is-active" : ""}`}
                aria-pressed={lang === code}
                onClick={() => setLang(code)}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
          {(isDemo || today) && (
            <span className="nav__pill">{isDemo ? t.pillDemo : t.pillDate(formatDate(today, lang))}</span>
          )}
        </div>
      </div>
    </nav>
  );
}
