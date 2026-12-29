import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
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
    <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
      {expenses.map((item) => (
        <li key={item.id}>
          <Link
            href={`/app/expenses/${item.id}`}
            className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 transition-colors hover:bg-sand/60 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto_auto]"
          >
            <CategoryIcon category={item.category} />
            <div className="min-w-0">
              <p className="truncate font-medium">
                {item.merchant ?? CATEGORY_LABELS[item.category]}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {formatDate(item.spentOn, locale)}
                {showCreator && ` · ${item.createdByName}`}
              </p>
              <StatusBadge status={item.status} className="mt-1.5 sm:hidden" />
            </div>
            <div className="text-right tabular-nums">
              <p className="font-semibold">
                {formatMoney(item.amountMinor, item.currency, locale)}
              </p>
              {item.currency !== baseCurrency && (
                <p className="text-sm text-muted-foreground">
                  {formatMoney(item.amountBaseMinor, baseCurrency, locale)}
                </p>
              )}
            </div>
            <StatusBadge
              status={item.status}
              className="hidden sm:inline-flex"
            />
            <ChevronRight
              className="hidden size-4 text-muted-foreground sm:block"
              aria-hidden="true"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
