import type { AnimationEvent, CSSProperties, Ref } from "react";
import type { Apartment } from "@/lib/types";
import {
  MATCHED_BY_LABELS,
  formatDate,
  formatMoney,
  formatPeriod,
  plural,
  reasonLabel,
  splitAddress,
} from "@/lib/format";
import StatusChip from "./StatusChip";
import ReviewNoteBox from "./ReviewNoteBox";

interface DetailPanelProps {
  apartment: Apartment;
  closing: boolean;
  notchX: number | null;
  onClose: () => void;
  onClosed: () => void;
  ref: Ref<HTMLElement>;
}

export default function DetailPanel({ apartment, closing, notchX, onClose, onClosed, ref }: DetailPanelProps) {
  const { street, city } = splitAddress(apartment.address);
  const history = apartment.history;

  // Podsumowanie
  const totalPaid = history.reduce((sum, row) => sum + row.amount_paid, 0);
  const totalMissing = history.filter((row) => row.status !== "paid").reduce((sum, row) => sum + row.missing, 0);
  const paidCount = history.filter((row) => row.status === "paid").length;
  const reviewCount = history.filter((row) => row.status === "needs_review").length;
  const overdueCount = history.filter((row) => row.is_overdue).length;

  // Panel zamyka się animacją; dopiero po jej końcu usuwamy go z DOM.
  // Sprawdzamy target, bo animationend "bąbelkuje" też z animacji elementów w środku.
  function handleAnimationEnd(event: AnimationEvent<HTMLElement>) {
    if (closing && event.target === event.currentTarget) onClosed();
  }

  return (
    <section
      ref={ref}
      id="apartment-detail"
      className={`detail ${closing ? "is-closing" : ""}`}
      onAnimationEnd={handleAnimationEnd}
      aria-label={`Szczegóły mieszkania ${apartment.id}`}
    >
      <div
        className="detail__notch"
        style={{ "--notch-x": notchX === null ? "50%" : `${notchX}px` } as CSSProperties}
      />

      <div className="detail__clip">
        {/* key = id: przy zmianie mieszkania treść pojawia się na nowo z animacją */}
        <div className="detail__inner" key={apartment.id}>
          <div className="detail__head">
            <div>
              <h2 className="detail__title">
                <span>{apartment.id}</span> {street}
              </h2>
              <p className="detail__tenant">
                {city} · <strong>{apartment.tenant_name}</strong> · {apartment.tenant_email}
              </p>
            </div>
            <button type="button" className="detail__close" onClick={onClose}>
              Zamknij ✕
            </button>
          </div>

          {/* PODSUMOWANIE */}
          <div className="summary">
            <div className="tile tile--blue">
              <small>Czynsz miesięczny</small>
              <strong>{formatMoney(apartment.rent_price)}</strong>
            </div>
            <div className="tile" style={{ animationDelay: "60ms" }}>
              <small>Wpłacono łącznie</small>
              <strong>{formatMoney(totalPaid)}</strong>
            </div>
            <div className={`tile ${totalMissing > 0 ? "tile--accent" : ""}`} style={{ animationDelay: "120ms" }}>
              <small>Do dopłaty</small>
              <strong>{formatMoney(totalMissing)}</strong>
            </div>
            <div className="tile" style={{ animationDelay: "180ms" }}>
              <small>Termin płatności</small>
              <strong>do {apartment.due_day}.</strong>
            </div>
          </div>
          <p className="summary-note">
            {plural(history.length, "okres", "okresy", "okresów")} · {paidCount} opłacone · {reviewCount} do
            sprawdzenia · {overdueCount} zaległe
          </p>

          <div className="detail__grid">
            {/* HISTORIA PŁATNOŚCI */}
            <div>
              <h3 className="block-title">Historia płatności</h3>
              {history.length === 0 ? (
                <p className="muted">Brak zapisanych płatności.</p>
              ) : (
                <ol className="history">
                  {history.map((row, i) => {
                    const percent = row.rent_price ? Math.min((row.amount_paid / row.rent_price) * 100, 100) : 0;
                    return (
                      <li className="history__item" key={row.period} style={{ animationDelay: `${150 + i * 80}ms` }}>
                        <div>
                          <div className="history__period">{formatPeriod(row.period)}</div>
                          <div className="history__dates">
                            Termin {formatDate(row.due_date)} · Wpłata {formatDate(row.paid_at)}
                          </div>
                        </div>
                        <StatusChip status={row.status} />

                        <div className="progress">
                          <div className="progress__bar">
                            <div
                              className={`progress__fill ${percent >= 100 ? "progress__fill--full" : ""}`}
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="progress__value">
                            {formatMoney(row.amount_paid)} / {formatMoney(row.rent_price)}
                          </span>
                        </div>

                        {row.reason && (
                          <p className="history__note history__note--warn">{reasonLabel(row.reason, row)}</p>
                        )}
                        {row.is_overdue && (
                          <p className="history__note">
                            {plural(row.days_late, "dzień", "dni", "dni")} po terminie
                            {row.owner_notified_at
                              ? ` · właściciel powiadomiony ${formatDate(row.owner_notified_at)}`
                              : " · właściciel jeszcze nie powiadomiony"}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>

            {/* KORESPONDENCJA */}
            <div>
              <h3 className="block-title">Korespondencja</h3>
              {apartment.messages.length === 0 ? (
                <p className="muted">Brak wiadomości od najemcy.</p>
              ) : (
                <ul className="messages">
                  {apartment.messages.map((m, i) => (
                    <li className="message" key={m.id} style={{ animationDelay: `${200 + i * 80}ms` }}>
                      <div className="message__top">
                        <p className="message__subject">{m.subject}</p>
                        {m.status && <StatusChip status={m.status} />}
                      </div>
                      <p className="message__meta">
                        {formatDate(m.received_at)} {m.received_at.slice(11, 16)} · {m.from_email}
                      </p>
                      <div className="message__flags">
                        {!m.processed && <span className="flag">nieprzetworzona</span>}
                        {m.matched_by && (
                          <span className={`flag ${m.matched_by !== "email" ? "flag--warn" : ""}`}>
                            dopasowano po: {MATCHED_BY_LABELS[m.matched_by] ?? m.matched_by}
                          </span>
                        )}
                        {m.sender_verified === false && <span className="flag flag--warn">nadawca niezweryfikowany</span>}
                        {(m.attachments_count ?? 1) > 1 && (
                          <span className="flag">
                            {plural(m.attachments_count, "załącznik", "załączniki", "załączników")}
                            {(m.notes ?? []).length > 0 && ` · ${(m.notes ?? []).length} do sprawdzenia`}
                          </span>
                        )}
                        {/* przy jednym załączniku pokazujemy powód; przy kilku każdy ma własną notatkę */}
                        {m.reason && (m.attachments_count ?? 1) <= 1 && (
                          <span className="flag flag--warn">{reasonLabel(m.reason)}</span>
                        )}
                      </div>
                      {(m.notes ?? []).map((note, n) => (
                        <ReviewNoteBox key={n} note={note} />
                      ))}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
