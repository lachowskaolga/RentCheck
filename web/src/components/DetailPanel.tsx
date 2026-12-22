import type { AnimationEvent, CSSProperties, Ref } from "react";
import type { Apartment } from "@/lib/types";
import { splitAddress } from "@/lib/format";
import { formatDate, formatMoney, formatPeriod } from "@/lib/i18n";
import StatusChip from "./StatusChip";
import ReviewNoteBox from "./ReviewNoteBox";
import { useLanguage } from "./LanguageProvider";

interface DetailPanelProps {
  apartment: Apartment;
  closing: boolean;
  notchX: number | null;
  onClose: () => void;
  onClosed: () => void;
  ref: Ref<HTMLElement>;
}

export default function DetailPanel({ apartment, closing, notchX, onClose, onClosed, ref }: DetailPanelProps) {
  const { lang, t } = useLanguage();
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
      aria-label={t.detailLabel(apartment.id)}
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
              {t.close} ✕
            </button>
          </div>

          {/* PODSUMOWANIE */}
          <div className="summary">
            <div className="tile tile--blue">
              <small>{t.monthlyRent}</small>
              <strong>{formatMoney(apartment.rent_price, lang)}</strong>
            </div>
            <div className="tile" style={{ animationDelay: "60ms" }}>
              <small>{t.totalPaid}</small>
              <strong>{formatMoney(totalPaid, lang)}</strong>
            </div>
            <div className={`tile ${totalMissing > 0 ? "tile--accent" : ""}`} style={{ animationDelay: "120ms" }}>
              <small>{t.toPay}</small>
              <strong>{formatMoney(totalMissing, lang)}</strong>
            </div>
            <div className="tile" style={{ animationDelay: "180ms" }}>
              <small>{t.paymentDue}</small>
              <strong>{t.dueShort(apartment.due_day)}</strong>
            </div>
          </div>
          <p className="summary-note">
            {t.summary(history.length, paidCount, reviewCount, overdueCount)}
          </p>

          <div className="detail__grid">
            {/* HISTORIA PŁATNOŚCI */}
            <div>
              <h3 className="block-title">{t.history}</h3>
              {history.length === 0 ? (
                <p className="muted">{t.noHistory}</p>
              ) : (
                <ol className="history">
                  {history.map((row, i) => {
                    const percent = row.rent_price ? Math.min((row.amount_paid / row.rent_price) * 100, 100) : 0;
                    return (
                      <li className="history__item" key={row.period} style={{ animationDelay: `${150 + i * 80}ms` }}>
                        <div>
                          <div className="history__period">{formatPeriod(row.period, lang)}</div>
                          <div className="history__dates">
                            {t.dueOn} {formatDate(row.due_date, lang)} · {t.paidOn} {formatDate(row.paid_at, lang)}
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
                            {formatMoney(row.amount_paid, lang)} / {formatMoney(row.rent_price, lang)}
                          </span>
                        </div>

                        {row.reason && (
                          <p className="history__note history__note--warn">{t.reason(row.reason, formatMoney(row.missing, lang))}</p>
                        )}
                        {row.is_overdue && (
                          <p className="history__note">
                            {t.daysLate(row.days_late)} ·{" "}
                            {row.owner_notified_at
                              ? t.ownerNotified(formatDate(row.owner_notified_at, lang))
                              : t.ownerNotNotified}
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
              <h3 className="block-title">{t.correspondence}</h3>
              {apartment.messages.length === 0 ? (
                <p className="muted">{t.noMessages}</p>
              ) : (
                <ul className="messages">
                  {apartment.messages.map((m, i) => (
                    <li className="message" key={m.id} style={{ animationDelay: `${200 + i * 80}ms` }}>
                      <div className="message__top">
                        <p className="message__subject">{m.subject}</p>
                        {m.status && <StatusChip status={m.status} />}
                      </div>
                      <p className="message__meta">
                        {formatDate(m.received_at, lang)} {m.received_at.slice(11, 16)} · {m.from_email}
                      </p>
                      <div className="message__flags">
                        {!m.processed && <span className="flag">{t.unprocessed}</span>}
                        {m.matched_by && (
                          <span className={`flag ${m.matched_by !== "email" ? "flag--warn" : ""}`}>
                            {t.matchedBy}: {t.matched[m.matched_by] ?? m.matched_by}
                          </span>
                        )}
                        {m.sender_verified === false && <span className="flag flag--warn">{t.senderUnverified}</span>}
                        {(m.attachments_count ?? 1) > 1 && (
                          <span className="flag">
                            {t.attachments(m.attachments_count)}
                            {(m.notes ?? []).length > 0 && ` · ${t.toReview((m.notes ?? []).length)}`}
                          </span>
                        )}
                        {/* przy jednym załączniku pokazujemy powód; przy kilku każdy ma własną notatkę */}
                        {m.reason && (m.attachments_count ?? 1) <= 1 && (
                          <span className="flag flag--warn">{t.reason(m.reason)}</span>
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
