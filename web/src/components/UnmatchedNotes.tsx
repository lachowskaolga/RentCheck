import type { UnmatchedMessage } from "@/lib/types";
import { formatDate, plural, reasonLabel } from "@/lib/format";
import ReviewNoteBox from "./ReviewNoteBox";

/** Potwierdzenia, których agent nie połączył z żadnym mieszkaniem. */
export default function UnmatchedNotes({ messages }: { messages: UnmatchedMessage[] }) {
  if (messages.length === 0) return null;

  return (
    <section className="unmatched" aria-label="Nieprzypisane potwierdzenia">
      <h2 className="unmatched__title">
        Nieprzypisane potwierdzenia
        <span className="unmatched__count">{plural(messages.length, "wiadomość", "wiadomości", "wiadomości")}</span>
      </h2>
      <ul className="unmatched__list">
        {messages.map((m) => (
          <li className="unmatched__item" key={m.id}>
            <p className="unmatched__subject">{m.subject}</p>
            <p className="unmatched__meta">
              {formatDate(m.received_at)} {m.received_at.slice(11, 16)} · {m.from_email}
            </p>
            {(m.notes ?? []).length > 0 ? (
              (m.notes ?? []).map((note, i) => <ReviewNoteBox key={i} note={note} />)
            ) : (
              <p className="unmatched__meta">{reasonLabel(m.reason)}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
