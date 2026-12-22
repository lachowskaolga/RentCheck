import type { PaymentStatus } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

export default function StatusChip({ status }: { status: PaymentStatus }) {
  const { t } = useLanguage();
  return <span className={`chip chip--${status}`}>{t.status[status]}</span>;
}
