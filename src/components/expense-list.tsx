import Link from "next/link";

import { StatusBadge } from "@/components/status-badge";
import { CATEGORY_LABELS } from "@/lib/expense-options";
import type { ExpenseListItem } from "@/lib/expenses";
import { formatDate } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";

type ExpenseListProps = {
  expenses: ExpenseListItem[];
  baseCurrency: string;
  locale: string;
  showCreator?: boolean;
};

export function ExpenseList({
  expenses,
  baseCurrency,
  locale,
  showCreator = false,
}: ExpenseListProps) {
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {expenses.map((item) => (
        <li key={item.id}>
          <Link
            href={`/app/expenses/${item.id}`}
            className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3 hover:bg-muted/50"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">
                {item.merchant ?? CATEGORY_LABELS[item.category]}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {formatDate(item.spentOn, locale)}
                {item.merchant && ` · ${CATEGORY_LABELS[item.category]}`}
                {showCreator && ` · ${item.createdByName}`}
              </p>
              <div className="mt-1">
                <StatusBadge status={item.status} />
              </div>
            </div>
            <div className="text-right tabular-nums">
              <p className="font-semibold">
                {formatMoney(item.amountBaseMinor, baseCurrency, locale)}
              </p>
              {item.currency !== baseCurrency && (
                <p className="text-sm text-muted-foreground">
                  {formatMoney(item.amountMinor, item.currency, locale)}
                </p>
              )}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
