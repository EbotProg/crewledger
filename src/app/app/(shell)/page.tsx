import type { Metadata } from "next";
import Link from "next/link";

import { CharterSummary } from "@/components/charter-summary";
import { ExpenseList } from "@/components/expense-list";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth-guards";
import { findCurrentCharter, listChartersWithTotals } from "@/lib/charters";
import { listMyRecentExpenses } from "@/lib/expenses";
import { formatDate } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Dashboard · Crewledger" };

export default async function DashboardPage() {
  const member = await requireMember();
  const [expenses, charters, locale] = await Promise.all([
    listMyRecentExpenses(member),
    listChartersWithTotals(member),
    getLocale(),
  ]);

  const charter = findCurrentCharter(charters);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        Welcome aboard, {member.userName}
      </h1>
      {charter && (
        <section className="flex flex-col gap-3">
          <div>
            <h2 className="text-lg font-semibold">
              {member.role === "captain" ? (
                <Link
                  href={`/app/charters/${charter.id}`}
                  className="underline underline-offset-4"
                >
                  {charter.name}
                </Link>
              ) : (
                charter.name
              )}
            </h2>
            <p className="text-sm text-muted-foreground">
              {formatDate(charter.startDate, locale)} –{" "}
              {formatDate(charter.endDate, locale)}
            </p>
          </div>
          <CharterSummary
            charter={charter}
            baseCurrency={member.baseCurrency}
            locale={locale}
          />
        </section>
      )}
      <Button asChild className="h-14 text-base font-semibold">
        <Link href="/app/expenses/new">Log expense</Link>
      </Button>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">My recent expenses</h2>
        {expenses.length > 0 ? (
          <ExpenseList
            expenses={expenses}
            baseCurrency={member.baseCurrency}
            locale={locale}
          />
        ) : (
          <p className="text-muted-foreground">
            Nothing logged yet. Your expenses will show up here.
          </p>
        )}
      </section>
    </div>
  );
}
