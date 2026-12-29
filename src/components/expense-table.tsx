import Link from "next/link";

import { CategoryIcon } from "@/components/category-icon";
import { StatusBadge } from "@/components/status-badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CATEGORY_LABELS } from "@/lib/expense-options";
import type { ExpenseListItem } from "@/lib/expenses";
import { formatDate } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";

type ExpenseTableProps = {
  expenses: ExpenseListItem[];
  baseCurrency: string;
  locale: string;
  showCreator: boolean;
};

/** The full expense list: cards on phones, a table on larger screens. */
export function ExpenseTable({
  expenses,
  baseCurrency,
  locale,
  showCreator,
}: ExpenseTableProps) {
  return (
    <>
      <ul className="mt-5 space-y-3 md:hidden">
        {expenses.map((item) => (
          <li key={item.id}>
            <Link
              href={`/app/expenses/${item.id}`}
              className="block rounded-2xl border bg-card p-4 transition-colors hover:bg-sand/60"
            >
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3">
                <CategoryIcon category={item.category} />
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {item.merchant ?? CATEGORY_LABELS[item.category]}
                  </p>
                  <p className="truncate text-sm text-muted-foreground">
                    {showCreator
                      ? item.createdByName
                      : CATEGORY_LABELS[item.category]}
                  </p>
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
              </div>
              <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t pt-3">
                <p className="truncate text-sm text-muted-foreground">
                  {formatDate(item.spentOn, locale)} ·{" "}
                  {item.charterName ?? "No charter"}
                </p>
                <StatusBadge status={item.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-5 hidden overflow-hidden rounded-2xl border bg-card md:block">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead className="pl-4">Date</TableHead>
              <TableHead>Merchant</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Charter</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">In {baseCurrency}</TableHead>
              <TableHead className="pr-4">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((item) => (
              <TableRow key={item.id} className="relative hover:bg-sand/60">
                <TableCell className="pl-4 text-muted-foreground">
                  {formatDate(item.spentOn, locale)}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <CategoryIcon
                      category={item.category}
                      className="size-8 [&_svg]:size-4"
                    />
                    <div className="max-w-44">
                      {/* The link's ::after covers the row, so all of it can be clicked. */}
                      <Link
                        href={`/app/expenses/${item.id}`}
                        className="block truncate font-medium underline-offset-4 after:absolute after:inset-0 hover:underline"
                      >
                        {item.merchant ?? CATEGORY_LABELS[item.category]}
                      </Link>
                      {showCreator && (
                        <p className="truncate text-xs text-muted-foreground">
                          {item.createdByName}
                        </p>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {CATEGORY_LABELS[item.category]}
                </TableCell>
                <TableCell className="max-w-40 truncate text-muted-foreground">
                  {item.charterName ?? "No charter"}
                </TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {formatMoney(item.amountMinor, item.currency, locale)}
                </TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">
                  {formatMoney(item.amountBaseMinor, baseCurrency, locale)}
                </TableCell>
                <TableCell className="pr-4">
                  <StatusBadge status={item.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
