import { type ExpenseStatus, STATUS_LABELS } from "@/lib/expense-options";
import { cn } from "@/lib/utils";

const styles: Record<ExpenseStatus, string> = {
  approved: "bg-teal/15 text-foreground",
  pending: "bg-sand text-foreground ring-1 ring-inset ring-input",
  rejected: "bg-destructive/10 text-destructive",
};

const dots: Record<ExpenseStatus, string> = {
  approved: "bg-teal",
  pending: "bg-muted-foreground",
  rejected: "bg-destructive",
};

type StatusBadgeProps = { status: ExpenseStatus; className?: string };

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        styles[status],
        className,
      )}
    >
      <span
        className={cn("size-1.5 rounded-full", dots[status])}
        aria-hidden="true"
      />
      {STATUS_LABELS[status]}
    </span>
  );
}
