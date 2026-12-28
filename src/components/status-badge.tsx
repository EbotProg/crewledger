import { Badge } from "@/components/ui/badge";
import { type ExpenseStatus, STATUS_LABELS } from "@/lib/expense-options";

const variants = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
} as const;

export function StatusBadge({ status }: { status: ExpenseStatus }) {
  return <Badge variant={variants[status]}>{STATUS_LABELS[status]}</Badge>;
}
