import type { Ref } from "react";
import type { Apartment } from "@/lib/types";
import { apartmentIssues, currentRow, splitAddress } from "@/lib/format";
import { formatMoney, formatPeriod, noteText } from "@/lib/i18n";
import StatusChip from "./StatusChip";
import { useLanguage } from "./LanguageProvider";

interface ApartmentCardProps {
  apartment: Apartment;
  currentPeriod: string;
  index: number;
  selected: boolean;
  onSelect: () => void;
  ref: Ref<HTMLButtonElement>;
}

export default function ApartmentCard({ apartment, currentPeriod, index, selected, onSelect, ref }: ApartmentCardProps) {
  const { lang, t } = useLanguage();
  const row = currentRow(apartment, currentPeriod);
  const { street, city } = splitAddress(apartment.address);
  // Najnowsza notatka agenta (maile są posortowane od najnowszego)
  const note = apartment.messages.flatMap((m) => m.notes ?? [])[0] ?? null;
  const text = note ? noteText(note, lang) : null;
  // Problemy z wcześniejszych miesięcy – wyjaśniają, czemu karta jest w filtrze,
  // mimo że status bieżącego miesiąca jest inny.
  const { olderReview, olderOverdue } = apartmentIssues(apartment, currentPeriod);
  const olderParts = [
    olderOverdue > 0 && t.olderOverdue(olderOverdue),
    olderReview > 0 && t.olderReview(olderReview),
  ].filter(Boolean);

  return (
    <button
      ref={ref}
      type="button"
      className={`card ${selected ? "is-selected" : ""}`}
      style={{ animationDelay: `${index * 70}ms` }}
      onClick={onSelect}
      aria-expanded={selected}
      aria-controls="apartment-detail"
    >
      <span className="card__top">
        <span className="card__period">{row ? formatPeriod(row.period, lang) : t.noPayments}</span>
        {row && <StatusChip status={row.status} />}
        {olderParts.length > 0 && (
          <span className="card__older">
            {t.earlier}: {olderParts.join(" · ")}
          </span>
        )}
      </span>

      {/* Skrót notatki – pełna treść w panelu po kliknięciu */}
      {note && (
        <span className="card__note">
          <span className="card__note-label">
            {note.source === "agent" ? t.cardNoteAgent : t.cardNoteTemplate}
          </span>
          <span className="card__note-title">{text?.title}</span>
          <span className="card__note-text">{text?.explanation}</span>
        </span>
      )}

      <span className="card__id">{apartment.id}</span>
      <span className="card__address">{street}</span>
      <span className="card__city">{city}</span>

      {/* Widoczne dopiero, gdy karta się rozszerzy (hover albo wybór) */}
      <span className="card__extra">
        <span className="card__extra-inner">
          <span className="card__fact">
            <span>{t.tenant}</span>
            <strong>{apartment.tenant_name}</strong>
          </span>
          <span className="card__fact">
            <span>{t.due}</span>
            <strong>{t.dueDay(apartment.due_day)}</strong>
          </span>
          {row && (
            <span className="card__fact">
              <span>{t.paid}</span>
              <strong>
                {formatMoney(row.amount_paid, lang)} / {formatMoney(row.rent_price, lang)}
              </strong>
            </span>
          )}
        </span>
      </span>

      <span className="card__bottom">
        <span className="card__rent">
          <small>{t.rent}</small>
          {formatMoney(apartment.rent_price, lang)}
        </span>
        <span className="card__arrow" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </span>
    </button>
  );
}
