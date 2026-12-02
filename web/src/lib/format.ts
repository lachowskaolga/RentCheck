import type { Apartment, PaymentRow, PaymentStatus } from "./types";

const money = new Intl.NumberFormat("pl-PL", {
  style: "currency",
  currency: "PLN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatMoney = (value: number) => money.format(value);

/** "2026-11-27" -> "27.11.2026" */
export const formatDate = (iso: string | null) =>
  iso ? iso.slice(0, 10).split("-").reverse().join(".") : "—";

/** "2026-11" -> "listopad 2026" */
export function formatPeriod(period: string) {
  const [y, m] = period.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("pl-PL", { month: "long", year: "numeric" });
}

/** "2026-11" -> "listopad '26" */
export function formatPeriodShort(period: string) {
  const [y, m] = period.split("-").map(Number);
  const month = new Date(y, m - 1, 1).toLocaleDateString("pl-PL", { month: "long" });
  return `${month} ’${String(y).slice(2)}`;
}

/** "ul. Lipowa 5/12, Warszawa" -> { street: "ul. Lipowa 5/12", city: "Warszawa" } */
export function splitAddress(address: string) {
  const [street, ...rest] = address.split(",");
  return { street: street.trim(), city: rest.join(",").trim() };
}

/** Polska odmiana: plural(2, "okres", "okresy", "okresów") -> "2 okresy" */
export function plural(n: number, one: string, few: string, many: string) {
  const lastTwo = n % 100;
  const last = n % 10;
  const word = n === 1 ? one : last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
  return `${n} ${word}`;
}

export const STATUS_LABELS: Record<PaymentStatus, string> = {
  paid: "Opłacone",
  pending: "Oczekuje",
  needs_review: "Do sprawdzenia",
  overdue: "Zaległe",
};

export function reasonLabel(reason: string | null, row?: PaymentRow) {
  switch (reason) {
    case "amount_mismatch":
      return row ? `Kwota się nie zgadza – brakuje ${formatMoney(row.missing)}` : "Kwota się nie zgadza";
    case "overpayment":
      return "Nadpłata – wpłacono więcej niż czynsz";
    case "wrong_period":
      return "Potwierdzenie dotyczy innego okresu";
    case "duplicate_payment":
      return "Drugie potwierdzenie za opłacony miesiąc";
    case "unreadable_attachment":
      return "Nie udało się odczytać załącznika";
    case "tenant_not_found":
      return "Nie znaleziono najemcy";
    case "unverified_sender":
      return "Nadawca niezweryfikowany – mail z innego adresu niż w bazie";
    default:
      return reason;
  }
}

export const MATCHED_BY_LABELS: Record<string, string> = {
  email: "e-mail",
  name: "imię i nazwisko z podpisu",
  attachment_sender_name: "nadawca przelewu",
  address: "adres z maila",
};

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
