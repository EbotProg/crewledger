import type { Metadata } from "next";
import Link from "next/link";

import { ExpenseList } from "@/components/expense-list";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth-guards";
import { listCharters } from "@/lib/charters";
import { NO_CHARTER, STATUS_LABELS } from "@/lib/expense-options";
import {
  expenseFiltersSchema,
  listExpenseMonths,
  listExpenses,
} from "@/lib/expenses";
import { formatMonth } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Expenses · Crewledger" };

function FilterSelect({
  label,
  name,
  value,
  options,
}: {
  label: string;
  name: string;
  value: string | undefined;
  options: [value: string, label: string][];
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      <select
        name={name}
        defaultValue={value ?? ""}
        className="h-11 rounded-lg border border-input bg-background px-3 text-base font-normal"
      >
        <option value="">All</option>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>
            {optionLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

export default async function ExpensesPage({
  searchParams,
}: PageProps<"/app/expenses">) {
  const member = await requireMember();
  const filters = expenseFiltersSchema.parse(await searchParams);
  const [expenses, months, charters, locale] = await Promise.all([
    listExpenses(member, filters),
    listExpenseMonths(member),
    listCharters(member),
    getLocale(),
  ]);
  const isFiltered = Object.values(filters).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
        <Button asChild className="h-11 px-4">
          <Link href="/app/expenses/new">Log expense</Link>
        </Button>
      </div>

      {/* The key resets the selects when the filters in the URL change. */}
      <form
        key={JSON.stringify(filters)}
        className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4"
      >
        <FilterSelect
          label="Month"
          name="month"
          value={filters.month}
          options={months.map((month) => [month, formatMonth(month, locale)])}
        />
        <FilterSelect
          label="Status"
          name="status"
          value={filters.status}
          options={Object.entries(STATUS_LABELS)}
        />
        <FilterSelect
          label="Charter"
          name="charter"
          value={filters.charter}
          options={[
            ...charters.map(({ id, name }): [string, string] => [id, name]),
            [NO_CHARTER, "No charter"],
          ]}
        />
        <Button type="submit" variant="outline" className="h-11">
          Apply
        </Button>
      </form>

      {expenses.length > 0 ? (
        <ExpenseList
          expenses={expenses}
          baseCurrency={member.baseCurrency}
          locale={locale}
          showCreator={member.role === "captain"}
        />
      ) : (
        <p className="text-muted-foreground">
          {isFiltered
            ? "No expenses match these filters."
            : "No expenses yet. Log the first one."}
        </p>
      )}
    </div>
  );
}
