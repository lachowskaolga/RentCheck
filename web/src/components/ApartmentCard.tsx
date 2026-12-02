import type { Ref } from "react";
import type { Apartment } from "@/lib/types";
import { apartmentIssues, currentRow, formatMoney, formatPeriod, splitAddress } from "@/lib/format";
import StatusChip from "./StatusChip";

interface ApartmentCardProps {
  apartment: Apartment;
  currentPeriod: string;
  index: number;
  selected: boolean;
  onSelect: () => void;
  ref: Ref<HTMLButtonElement>;
}

export default function ApartmentCard({ apartment, currentPeriod, index, selected, onSelect, ref }: ApartmentCardProps) {
  const row = currentRow(apartment, currentPeriod);
  const { street, city } = splitAddress(apartment.address);
  // Najnowsza notatka agenta (maile są posortowane od najnowszego)
  const note = apartment.messages.flatMap((m) => m.notes ?? [])[0] ?? null;
  // Problemy z wcześniejszych miesięcy – wyjaśniają, czemu karta jest w filtrze,
  // mimo że status bieżącego miesiąca jest inny.
  const { olderReview, olderOverdue } = apartmentIssues(apartment, currentPeriod);
  const olderParts = [
    olderOverdue > 0 && `${olderOverdue} zaległe`,
    olderReview > 0 && `${olderReview} do sprawdzenia`,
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
        <span className="card__period">{row ? formatPeriod(row.period) : "brak płatności"}</span>
        {row && <StatusChip status={row.status} />}
        {olderParts.length > 0 && (
          <span className="card__older">Wcześniej: {olderParts.join(" · ")}</span>
        )}
      </span>

      {/* Skrót notatki – pełna treść w panelu po kliknięciu */}
      {note && (
        <span className="card__note">
          <span className="card__note-label">
            {note.source === "agent" ? "✦ Notatka agenta AI" : "Notatka automatyczna"}
          </span>
          <span className="card__note-title">{note.title}</span>
          <span className="card__note-text">{note.explanation}</span>
        </span>
      )}

      <span className="card__id">{apartment.id}</span>
      <span className="card__address">{street}</span>
      <span className="card__city">{city}</span>

      {/* Widoczne dopiero, gdy karta się rozszerzy (hover albo wybór) */}
      <span className="card__extra">
        <span className="card__extra-inner">
          <span className="card__fact">
            <span>Najemca</span>
            <strong>{apartment.tenant_name}</strong>
          </span>
          <span className="card__fact">
            <span>Termin</span>
            <strong>do {apartment.due_day}. dnia miesiąca</strong>
          </span>
          {row && (
            <span className="card__fact">
              <span>Wpłacono</span>
              <strong>
                {formatMoney(row.amount_paid)} / {formatMoney(row.rent_price)}
              </strong>
            </span>
          )}
        </span>
      </span>

      <span className="card__bottom">
        <span className="card__rent">
          <small>Czynsz</small>
          {formatMoney(apartment.rent_price)}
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
