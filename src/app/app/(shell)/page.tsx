import type { Metadata } from "next";
import Link from "next/link";

import { ExpenseList } from "@/components/expense-list";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth-guards";
import { listMyRecentExpenses } from "@/lib/expenses";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Dashboard · Crewledger" };

export default async function DashboardPage() {
  const member = await requireMember();
  const [expenses, locale] = await Promise.all([
    listMyRecentExpenses(member),
    getLocale(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">
        Welcome aboard, {member.userName}
      </h1>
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
