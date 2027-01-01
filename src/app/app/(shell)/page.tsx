import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { ActiveCharterCard } from "@/components/active-charter-card";
import { ExpenseList } from "@/components/expense-list";
import { UnsentExpenses } from "@/components/unsent-expenses";
import { requireMember } from "@/lib/auth-guards";
import { findCurrentCharter, listChartersWithTotals } from "@/lib/charters";
import { listMyRecentExpenses } from "@/lib/expenses";
import { getLocale } from "@/lib/locale";
import { cn } from "@/lib/utils";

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
    <>
      <h1 className="sr-only">Dashboard</h1>
      <UnsentExpenses
        userId={member.userId}
        locale={locale}
        editHref="/app/expenses/new?unsent="
      />

      <div
        className={cn(
          "grid gap-5",
          charter && "md:grid-cols-[minmax(0,1fr)_auto] md:items-start",
        )}
      >
        {charter && (
          <ActiveCharterCard
            charter={charter}
            baseCurrency={member.baseCurrency}
            locale={locale}
            linked={member.role === "captain"}
          />
        )}
        <Link
          href="/app/expenses/new"
          className="flex h-14 items-center justify-center gap-2 rounded-xl bg-teal px-6 text-base font-semibold text-teal-foreground transition-colors hover:bg-teal/90 focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-hidden md:w-56"
        >
          <Plus className="size-5" aria-hidden="true" />
          Log expense
        </Link>
      </div>

      <section aria-labelledby="recent" className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 id="recent" className="text-lg font-semibold tracking-tight">
            My recent expenses
          </h2>
          <Link
            href="/app/expenses"
            className="text-sm font-medium underline-offset-4 hover:underline"
          >
            See all
          </Link>
        </div>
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
    </>
  );
}
