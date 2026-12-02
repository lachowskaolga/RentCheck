"use client";

import { useEffect, useRef, useState } from "react";
import type { Apartment, UnmatchedMessage } from "@/lib/types";
import { currentRow } from "@/lib/format";
import ApartmentCard from "./ApartmentCard";
import DetailPanel from "./DetailPanel";
import UnmatchedNotes from "./UnmatchedNotes";

type Filter = "all" | "needs_review" | "overdue" | "paid";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Wszystkie" },
  { value: "needs_review", label: "Do sprawdzenia" },
  { value: "overdue", label: "Zaległe" },
  { value: "paid", label: "Opłacone" },
];

// Filtr porównuje dokładnie ten status, który widać na karcie (bieżący miesiąc),
// więc każde mieszkanie jest w jednym filtrze. Starsze problemy pokazuje linia "Wcześniej: …" na karcie.
function matchesFilter(apartment: Apartment, filter: Filter, currentPeriod: string) {
  if (filter === "all") return true;
  return currentRow(apartment, currentPeriod)?.status === filter;
}

interface ApartmentsProps {
  apartments: Apartment[];
  currentPeriod: string;
  unmatched: UnmatchedMessage[];
  subtitle: string;
}

export default function Apartments({ apartments, currentPeriod, unmatched, subtitle }: ApartmentsProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [notchX, setNotchX] = useState<number | null>(null);

  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const cardsRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const visible = apartments.filter((apt) => matchesFilter(apt, filter, currentPeriod));
  const selected = apartments.find((apt) => apt.id === selectedId) ?? null;

  function handleSelect(id: string) {
    if (id === selectedId && !closing) {
      setClosing(true); // drugie kliknięcie w tę samą kartę zamyka panel
      return;
    }
    setClosing(false);
    setSelectedId(id);
  }

  function handleFilter(next: Filter) {
    setFilter(next);
    // Jeśli wybrane mieszkanie zniknie po filtrowaniu – zamykamy panel.
    const stillVisible = apartments.some((apt) => apt.id === selectedId && matchesFilter(apt, next, currentPeriod));
    if (selectedId && !stillVisible) {
      setSelectedId(null);
      setClosing(false);
    }
  }

  function handleClosed() {
    setSelectedId(null);
    setClosing(false);
  }

  // Trójkąt nad panelem wskazuje środek wybranej karty. Karty zmieniają szerokość
  // (animacja hover), więc liczymy pozycję w pętli przez czas trwania animacji.
  useEffect(() => {
    if (!selectedId) return;

    const update = () => {
      const card = cardRefs.current.get(selectedId);
      const panel = panelRef.current;
      if (!card || !panel) return;
      const cardBox = card.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      const x = cardBox.left + cardBox.width / 2 - panelBox.left;
      setNotchX(Math.min(Math.max(x, 32), panelBox.width - 32));
    };

    let frame = 0;
    const until = performance.now() + 900;
    const loop = () => {
      update();
      if (performance.now() < until) frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const cards = cardsRef.current;
    window.addEventListener("resize", update);
    cards?.addEventListener("scroll", update, { passive: true });
    cards?.addEventListener("transitionend", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", update);
      cards?.removeEventListener("scroll", update);
      cards?.removeEventListener("transitionend", update);
    };
  }, [selectedId]);

  // Po otwarciu przewijamy tak, żeby panel był widoczny; Escape zamyka panel.
  useEffect(() => {
    if (!selectedId) return;
    const timer = window.setTimeout(
      () => panelRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
      120,
    );
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setClosing(true);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedId]);

  return (
    <>
      <section className="apartments" id="apartments">
        <div className="section-head">
          <div>
            <h1 className="section-head__title">Czynsze właściciela</h1>
            <p className="section-head__subtitle">{subtitle}</p>
          </div>
          <div className="filters" role="group" aria-label="Filtr statusu">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`filter ${filter === f.value ? "is-active" : ""}`}
                aria-pressed={filter === f.value}
                onClick={() => handleFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <UnmatchedNotes messages={unmatched} />

        <div className="cards" ref={cardsRef}>
          {visible.map((apt, index) => (
            <ApartmentCard
              key={apt.id}
              apartment={apt}
              currentPeriod={currentPeriod}
              index={index}
              selected={apt.id === selectedId && !closing}
              onSelect={() => handleSelect(apt.id)}
              ref={(el) => {
                if (el) cardRefs.current.set(apt.id, el);
                else cardRefs.current.delete(apt.id);
              }}
            />
          ))}
        </div>
        {visible.length === 0 && <p className="empty">Brak mieszkań z tym statusem.</p>}
      </section>

      {selected && (
        <DetailPanel
          ref={panelRef}
          apartment={selected}
          closing={closing}
          notchX={notchX}
          onClose={() => setClosing(true)}
          onClosed={handleClosed}
        />
      )}
    </>
  );
}
