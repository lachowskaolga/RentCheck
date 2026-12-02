import type { ReviewNote } from "@/lib/types";
import { MATCHED_BY_LABELS, formatMoney, formatPeriod } from "@/lib/format";

/** Notatka z wyjaśnieniem, dlaczego wpłata wymaga sprawdzenia. */
export default function ReviewNoteBox({ note }: { note: ReviewNote }) {
  const f = note.facts;

  // Pokazujemy tylko te fakty, które są znane
  const facts: [string, string][] = [];
  if (f.attachment_file) facts.push(["Plik", f.attachment_file]);
  if (f.period) facts.push(["Okres", formatPeriod(f.period)]);
  if (f.amount_in_email) facts.push(["Kwota w mailu", f.amount_in_email]);
  facts.push(["Kwota na potwierdzeniu", f.amount_on_confirmation ?? "brak"]);
  if (f.expected !== null) facts.push(["Oczekiwano", formatMoney(f.expected)]);
  if (f.total_paid !== null) facts.push(["Wpłacono łącznie", formatMoney(f.total_paid)]);
  if (f.attachment_sender) facts.push(["Nadawca przelewu", f.attachment_sender]);
  if (f.attachment_title) facts.push(["Tytuł przelewu", f.attachment_title]);
  if (f.matched_by) facts.push(["Dopasowano po", MATCHED_BY_LABELS[f.matched_by] ?? f.matched_by]);

  return (
    <div className="note" role="note">
      <p className={`note__label ${note.source === "agent" ? "note__label--ai" : ""}`}>
        {note.source === "agent" ? "✦ Wygenerowane przez agenta AI" : "Wygenerowane automatycznie (bez AI)"}
      </p>
      <p className="note__title">{note.title}</p>
      <p className="note__text">{note.explanation}</p>
      <p className="note__action">
        <strong>Co zrobić:</strong> {note.suggested_action}
      </p>
      <dl className="note__facts">
        {facts.map(([label, value]) => (
          <div key={label} className={label.startsWith("Kwota") && f.amounts_differ ? "is-diff" : undefined}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
