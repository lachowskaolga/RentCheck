import type { Apartment, PaymentRow } from "./types";

// Funkcje niezależne od języka. Teksty i formatowanie kwot/dat dla PL i EN są w lib/i18n.ts.

/** "ul. Lipowa 5/12, Warszawa" -> { street: "ul. Lipowa 5/12", city: "Warszawa" } */
export function splitAddress(address: string) {
  const [street, ...rest] = address.split(",");
  return { street: street.trim(), city: rest.join(",").trim() };
}

/**
 * Problemy z wcześniejszych miesięcy (bez bieżącego) – linia "Wcześniej: …" na karcie.
 * Filtry ich nie używają: filtr patrzy tylko na status bieżącego miesiąca, widoczny na karcie.
 */
export function apartmentIssues(apartment: Apartment, currentPeriod: string) {
  const older = apartment.history.filter((row) => row.period !== currentPeriod);
  return {
    olderReview: older.filter((row) => row.status === "needs_review").length,
    olderOverdue: older.filter((row) => row.status === "overdue").length,
  };
}

/** Status karty = status bieżącego okresu (albo najnowszego, jeśli bieżącego brak). */
export function currentRow(apartment: Apartment, period: string): PaymentRow | undefined {
  return apartment.history.find((row) => row.period === period) ?? apartment.history[0];
}
