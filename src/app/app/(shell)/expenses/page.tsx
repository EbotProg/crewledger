import { Plus, SearchX } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ExpenseFilters } from "@/components/expense-filters";
import { ExpenseTable } from "@/components/expense-table";
import { MarkViewed } from "@/components/notifications";
import { UnsentExpenses } from "@/components/unsent-expenses";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth-guards";
import { listCharters } from "@/lib/charters";
import { NO_CHARTER } from "@/lib/expense-options";
import {
  countExpenses,
  expenseFiltersSchema,
  listExpenseMonths,
  listExpenses,
} from "@/lib/expenses";
import { formatMonth } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Expenses · Crewledger" };

export default async function ExpensesPage({
  searchParams,
}: PageProps<"/app/expenses">) {
  const member = await requireMember();
  const filters = expenseFiltersSchema.parse(await searchParams);
  const [expenses, total, months, charters, locale] = await Promise.all([
    listExpenses(member, filters),
    countExpenses(member),
    listExpenseMonths(member),
    listCharters(member),
    getLocale(),
  ]);

  // A month in the address may have no expenses, but still has to be shown.
  if (filters.month && !months.includes(filters.month)) {
    months.push(filters.month);
  }

  return (
    <>
      <MarkViewed expenseIds={expenses.map((item) => item.id)} />
      <UnsentExpenses
        userId={member.userId}
        locale={locale}
        editHref="/app/expenses/new?unsent="
      />
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-tight">
            Expenses
          </h1>
          <p className="text-sm text-muted-foreground">
            {expenses.length} of {total} shown
          </p>
        </div>
        <Link
          href="/app/expenses/new"
          className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-teal px-4 text-sm font-semibold text-teal-foreground transition-colors hover:bg-teal/90"
        >
          <Plus className="size-4" aria-hidden="true" />
          Log expense
        </Link>
      </div>

      {total === 0 ? (
        <p className="mt-5 text-muted-foreground">
          No expenses yet. Log the first one.
        </p>
      ) : (
        <ExpenseFilters
          filters={filters}
          months={months.map((month) => ({
            value: month,
            label: formatMonth(month, locale),
          }))}
          charters={[
            ...charters.map(({ id, name }) => ({ value: id, label: name })),
            { value: NO_CHARTER, label: "No charter (running cost)" },
          ]}
        />
      )}

      {expenses.length > 0 && (
        <ExpenseTable
          expenses={expenses}
          baseCurrency={member.baseCurrency}
          locale={locale}
          showCreator={member.role === "captain"}
        />
      )}

      {expenses.length === 0 && total > 0 && (
        <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-input bg-card px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-sand">
            <SearchX className="size-6" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-lg font-semibold tracking-tight">
            No expenses match these filters
          </h2>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Try another month, status or charter, or clear the filters to see
            everything.
          </p>
          <Button asChild variant="outline" className="mt-5 h-11 px-4">
            <Link href="/app/expenses" replace>
              Clear filters
            </Link>
          </Button>
        </div>
      )}
    </>
  );
}
