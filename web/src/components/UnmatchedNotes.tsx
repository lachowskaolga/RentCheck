import type { UnmatchedMessage } from "@/lib/types";
import { formatDate } from "@/lib/i18n";
import ReviewNoteBox from "./ReviewNoteBox";
import { useLanguage } from "./LanguageProvider";

/** Potwierdzenia, których agent nie połączył z żadnym mieszkaniem. */
export default function UnmatchedNotes({ messages }: { messages: UnmatchedMessage[] }) {
  const { lang, t } = useLanguage();
  if (messages.length === 0) return null;

  return (
    <section className="unmatched" aria-label={t.unmatchedTitle}>
      <h2 className="unmatched__title">
        {t.unmatchedTitle}
        <span className="unmatched__count">{t.messages(messages.length)}</span>
      </h2>
      <ul className="unmatched__list">
        {messages.map((m) => (
          <li className="unmatched__item" key={m.id}>
            <p className="unmatched__subject">{m.subject}</p>
            <p className="unmatched__meta">
              {formatDate(m.received_at, lang)} {m.received_at.slice(11, 16)} · {m.from_email}
            </p>
            {(m.notes ?? []).length > 0 ? (
              (m.notes ?? []).map((note, i) => <ReviewNoteBox key={i} note={note} />)
            ) : (
              <p className="unmatched__meta">{m.reason ? t.reason(m.reason) : null}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
