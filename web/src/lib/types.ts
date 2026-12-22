// Typy danych zapisywanych przez rental_care.py (build_dashboard_data).

export type PaymentStatus = "pending" | "paid" | "needs_review" | "overdue";

export interface PaymentRow {
  period: string; // "RRRR-MM"
  status: PaymentStatus;
  reason: string | null;
  is_overdue: boolean;
  days_late: number;
  amount_paid: number;
  rent_price: number;
  missing: number;
  paid_at: string | null;
  due_date: string;
  owner_notified_at: string | null;
}

// Fakty ustalone przez kod (build_review_facts w rental_care.py)
export interface ReviewFacts {
  reason: string | null;
  period: string | null;
  from_email: string;
  apartment_id: string | null;
  matched_by: string | null;
  sender_verified: boolean;
  attachment_file?: string | null; // nazwa pliku potwierdzenia (mail może mieć kilka)
  attachment_sender: string | null;
  attachment_title: string | null;
  attachment_date: string | null;
  amount_in_email: string | null;
  amount_on_confirmation: string | null;
  amounts_differ: boolean;
  expected: number | null;
  total_paid: number | null;
  missing: number | null;
  excess: number | null;
}

// Treść notatki w jednym języku
export interface NoteText {
  title: string;
  explanation: string;
  suggested_action: string;
}

// Notatka dla właściciela, gdy wpłata wymaga sprawdzenia.
// Pola główne = wersja polska, "en" = angielska (brak w danych sprzed wersji dwujęzycznej).
export interface ReviewNote extends NoteText {
  en?: NoteText;
  source: "agent" | "template"; // agent = napisał Claude, template = szablon w kodzie
  facts: ReviewFacts;
}

export interface UnmatchedMessage {
  id: string;
  received_at: string;
  from_email: string;
  subject: string;
  reason: string | null;
  notes: ReviewNote[]; // po jednej na każde potwierdzenie, które się nie zgadza
}

export interface MessageRow {
  id: string;
  received_at: string;
  from_email: string;
  subject: string;
  processed: boolean;
  attachments_count: number;
  matched_by: string | null;
  sender_verified: boolean | null;
  status: PaymentStatus | null; // podsumowanie wszystkich załączników maila
  reason: string | null;
  notes: ReviewNote[]; // po jednej na każde potwierdzenie, które się nie zgadza
}

export interface Apartment {
  id: string;
  address: string;
  tenant_name: string;
  tenant_email: string;
  rent_price: number;
  due_day: number;
  history: PaymentRow[]; // od najnowszego okresu
  messages: MessageRow[];
}

export interface DashboardData {
  generated_at: string;
  today: string;
  current_period: string;
  owner: { name: string };
  apartments: Apartment[];
  unmatched_messages: UnmatchedMessage[];
  isDemo?: boolean; // true = fikcyjne dane testowe (publiczne demo)
}
