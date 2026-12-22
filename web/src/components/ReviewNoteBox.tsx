import type { ReviewNote } from "@/lib/types";
import { formatMoney, formatPeriod, noteText } from "@/lib/i18n";
import { useLanguage } from "./LanguageProvider";

/** Notatka z wyjaśnieniem, dlaczego wpłata wymaga sprawdzenia.
 *  Treść (PL lub EN) napisał agent w rental_care.py; etykiety faktów tłumaczy lib/i18n.ts. */
export default function ReviewNoteBox({ note }: { note: ReviewNote }) {
  const { lang, t } = useLanguage();
  const f = note.facts;
  const text = noteText(note, lang); // treść notatki w wybranym języku

  // Pokazujemy tylko te fakty, które są znane. Trzeci element: czy to kwota (do wyróżnienia różnicy).
  const facts: [string, string, boolean][] = [];
  if (f.attachment_file) facts.push([t.fact.file, f.attachment_file, false]);
  if (f.period) facts.push([t.fact.period, formatPeriod(f.period, lang), false]);
  if (f.amount_in_email) facts.push([t.fact.amountEmail, f.amount_in_email, true]);
  facts.push([t.fact.amountConfirmation, f.amount_on_confirmation ?? t.fact.none, true]);
  if (f.expected !== null) facts.push([t.fact.expected, formatMoney(f.expected, lang), false]);
  if (f.total_paid !== null) facts.push([t.fact.totalPaid, formatMoney(f.total_paid, lang), false]);
  if (f.attachment_sender) facts.push([t.fact.sender, f.attachment_sender, false]);
  if (f.attachment_title) facts.push([t.fact.title, f.attachment_title, false]);
  if (f.matched_by) facts.push([t.fact.matchedBy, t.matched[f.matched_by] ?? f.matched_by, false]);

  return (
    <div className="note" role="note">
      <p className={`note__label ${note.source === "agent" ? "note__label--ai" : ""}`}>
        {note.source === "agent" ? t.noteAgent : t.noteTemplate}
      </p>
      <p className="note__title">{text.title}</p>
      <p className="note__text">{text.explanation}</p>
      <p className="note__action">
        <strong>{t.whatToDo}</strong> {text.suggested_action}
      </p>
      <dl className="note__facts">
        {facts.map(([label, value, isAmount]) => (
          <div key={label} className={isAmount && f.amounts_differ ? "is-diff" : undefined}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
