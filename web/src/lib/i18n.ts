import type { NoteText, PaymentStatus, ReviewNote } from "./types";

// Wersje językowe panelu. Teksty interfejsu są tutaj; dane (adresy, tematy maili,
// treść notatek agenta) pochodzą z rental_care.py i nie są tłumaczone.
export type Lang = "pl" | "en";

const LOCALE: Record<Lang, string> = { pl: "pl-PL", en: "en-GB" };

/** Odmiana liczebników: PL ma 3 formy (1 / 2–4 / 5+), EN – 2 (1 / reszta). */
function countPl(n: number, one: string, few: string, many: string) {
  const lastTwo = n % 100;
  const last = n % 10;
  const word = n === 1 ? one : last >= 2 && last <= 4 && (lastTwo < 12 || lastTwo > 14) ? few : many;
  return `${n} ${word}`;
}
const countEn = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const pl = {
  htmlTitle: "RentCheck – czynsze",
  loading: "Ładowanie danych…",
  pillDate: (date: string) => `Stan na ${date}`,
  pillDemo: "Demo · dane testowe",
  langSwitch: "Język",
  noDataTitle: "Brak danych",
  noDataBefore: "Uruchom w terminalu",
  noDataAfter: "i odśwież stronę.",
  pageTitle: "Czynsze właściciela",
  filtersLabel: "Filtr statusu",
  filters: { all: "Wszystkie", needs_review: "Do sprawdzenia", overdue: "Zaległe", paid: "Opłacone" },
  empty: "Brak mieszkań z tym statusem.",
  status: { paid: "Opłacone", pending: "Oczekuje", needs_review: "Do sprawdzenia", overdue: "Zaległe" } as Record<PaymentStatus, string>,

  // karta
  noPayments: "brak płatności",
  earlier: "Wcześniej",
  olderOverdue: (n: number) => `${n} zaległe`,
  olderReview: (n: number) => `${n} do sprawdzenia`,
  cardNoteAgent: "✦ Notatka agenta AI",
  cardNoteTemplate: "Notatka automatyczna",
  tenant: "Najemca",
  dueDay: (d: number) => `do ${d}. dnia miesiąca`,
  due: "Termin",
  paid: "Wpłacono",
  rent: "Czynsz",

  // panel szczegółów
  detailLabel: (id: string) => `Szczegóły mieszkania ${id}`,
  close: "Zamknij",
  monthlyRent: "Czynsz miesięczny",
  totalPaid: "Wpłacono łącznie",
  toPay: "Do dopłaty",
  paymentDue: "Termin płatności",
  dueShort: (d: number) => `do ${d}.`,
  summary: (periods: number, paid: number, review: number, overdue: number) =>
    `${countPl(periods, "okres", "okresy", "okresów")} · ${paid} opłacone · ${review} do sprawdzenia · ${overdue} zaległe`,
  history: "Historia płatności",
  noHistory: "Brak zapisanych płatności.",
  dueOn: "Termin",
  paidOn: "Wpłata",
  daysLate: (n: number) => `${countPl(n, "dzień", "dni", "dni")} po terminie`,
  ownerNotified: (date: string) => `właściciel powiadomiony ${date}`,
  ownerNotNotified: "właściciel jeszcze nie powiadomiony",
  correspondence: "Korespondencja",
  noMessages: "Brak wiadomości od najemcy.",
  unprocessed: "nieprzetworzona",
  matchedBy: "dopasowano po",
  senderUnverified: "nadawca niezweryfikowany",
  attachments: (n: number) => countPl(n, "załącznik", "załączniki", "załączników"),
  toReview: (n: number) => `${n} do sprawdzenia`,

  // notatka
  noteAgent: "✦ Wygenerowane przez agenta AI",
  noteTemplate: "Wygenerowane automatycznie (bez AI)",
  whatToDo: "Co zrobić:",
  fact: {
    file: "Plik",
    period: "Okres",
    amountEmail: "Kwota w mailu",
    amountConfirmation: "Kwota na potwierdzeniu",
    expected: "Oczekiwano",
    totalPaid: "Wpłacono łącznie",
    sender: "Nadawca przelewu",
    title: "Tytuł przelewu",
    matchedBy: "Dopasowano po",
    none: "brak",
  },

  // nieprzypisane
  unmatchedTitle: "Nieprzypisane potwierdzenia",
  messages: (n: number) => countPl(n, "wiadomość", "wiadomości", "wiadomości"),

  matched: {
    email: "e-mail",
    name: "imię i nazwisko z podpisu",
    attachment_sender_name: "nadawca przelewu",
    address: "adres z maila",
  } as Record<string, string>,

  reason: (reason: string, missing?: string) =>
    ({
      amount_mismatch: missing ? `Kwota się nie zgadza – brakuje ${missing}` : "Kwota się nie zgadza",
      overpayment: "Nadpłata – wpłacono więcej niż czynsz",
      wrong_period: "Potwierdzenie dotyczy innego okresu",
      duplicate_payment: "Drugie potwierdzenie za opłacony miesiąc",
      unreadable_attachment: "Nie udało się odczytać załącznika",
      tenant_not_found: "Nie znaleziono najemcy",
      unverified_sender: "Nadawca niezweryfikowany – mail z innego adresu niż w bazie",
    })[reason] ?? reason,
};

const en: typeof pl = {
  htmlTitle: "RentCheck – rent",
  loading: "Loading data…",
  pillDate: (date: string) => `As of ${date}`,
  pillDemo: "Demo · test data",
  langSwitch: "Language",
  noDataTitle: "No data",
  noDataBefore: "Run",
  noDataAfter: "in the terminal and refresh the page.",
  pageTitle: "Owner's rent",
  filtersLabel: "Status filter",
  filters: { all: "All", needs_review: "Needs review", overdue: "Overdue", paid: "Paid" },
  empty: "No apartments with this status.",
  status: { paid: "Paid", pending: "Pending", needs_review: "Needs review", overdue: "Overdue" },

  noPayments: "no payments",
  earlier: "Earlier",
  olderOverdue: (n: number) => `${n} overdue`,
  olderReview: (n: number) => `${n} to review`,
  cardNoteAgent: "✦ AI agent note",
  cardNoteTemplate: "Automatic note",
  tenant: "Tenant",
  dueDay: (d: number) => `by day ${d} of the month`,
  due: "Due",
  paid: "Paid",
  rent: "Rent",

  detailLabel: (id: string) => `Apartment ${id} details`,
  close: "Close",
  monthlyRent: "Monthly rent",
  totalPaid: "Total paid",
  toPay: "Outstanding",
  paymentDue: "Payment due",
  dueShort: (d: number) => `day ${d}`,
  summary: (periods: number, paid: number, review: number, overdue: number) =>
    `${countEn(periods, "period", "periods")} · ${paid} paid · ${review} to review · ${overdue} overdue`,
  history: "Payment history",
  noHistory: "No payments recorded.",
  dueOn: "Due",
  paidOn: "Paid",
  daysLate: (n: number) => `${countEn(n, "day", "days")} late`,
  ownerNotified: (date: string) => `owner notified ${date}`,
  ownerNotNotified: "owner not notified yet",
  correspondence: "Correspondence",
  noMessages: "No messages from the tenant.",
  unprocessed: "not processed",
  matchedBy: "matched by",
  senderUnverified: "unverified sender",
  attachments: (n: number) => countEn(n, "attachment", "attachments"),
  toReview: (n: number) => `${n} to review`,

  noteAgent: "✦ Generated by an AI agent",
  noteTemplate: "Generated automatically (no AI)",
  whatToDo: "What to do:",
  fact: {
    file: "File",
    period: "Period",
    amountEmail: "Amount in email",
    amountConfirmation: "Amount on confirmation",
    expected: "Expected",
    totalPaid: "Total paid",
    sender: "Transfer sender",
    title: "Transfer title",
    matchedBy: "Matched by",
    none: "none",
  },

  unmatchedTitle: "Unmatched confirmations",
  messages: (n: number) => countEn(n, "message", "messages"),

  matched: {
    email: "email address",
    name: "name in signature",
    attachment_sender_name: "transfer sender",
    address: "address in email",
  },

  reason: (reason: string, missing?: string) =>
    ({
      amount_mismatch: missing ? `Amount doesn't match – ${missing} missing` : "Amount doesn't match",
      overpayment: "Overpayment – more than the rent was paid",
      wrong_period: "Confirmation is for a different period",
      duplicate_payment: "Second confirmation for a paid month",
      unreadable_attachment: "Attachment couldn't be read",
      tenant_not_found: "Tenant not found",
      unverified_sender: "Unverified sender – email from an address not in the database",
    })[reason] ?? reason,
};

export const DICTIONARIES: Record<Lang, typeof pl> = { pl, en };
export type Dictionary = typeof pl;

/** Treść notatki agenta w wybranym języku; bez wersji EN (stare dane) – polska. */
export function noteText(note: ReviewNote, lang: Lang): NoteText {
  return lang === "en" && note.en ? note.en : note;
}

/** Kwota w PLN w formacie danego języka: "3 800 zł" / "PLN 3,800" */
export function formatMoney(value: number, lang: Lang) {
  return new Intl.NumberFormat(LOCALE[lang], {
    style: "currency",
    currency: "PLN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/** "2026-11-27" -> "27.11.2026" (PL) / "27/11/2026" (EN) */
export function formatDate(iso: string | null, lang: Lang) {
  if (!iso) return "—";
  return iso.slice(0, 10).split("-").reverse().join(lang === "pl" ? "." : "/");
}

/** "2026-11" -> "listopad 2026" / "November 2026" */
export function formatPeriod(period: string, lang: Lang) {
  const [y, m] = period.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(LOCALE[lang], { month: "long", year: "numeric" });
}
