import { STATUS_LABELS } from "@/lib/format";
import type { PaymentStatus } from "@/lib/types";

export default function StatusChip({ status }: { status: PaymentStatus }) {
  return <span className={`chip chip--${status}`}>{STATUS_LABELS[status]}</span>;
}
