import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { requireCaptain } from "@/lib/auth-guards";
import { listExpenseMonths } from "@/lib/expenses";
import { formatMonth } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Reports · Crewledger" };

export default async function ReportsPage() {
  const captain = await requireCaptain();
  const [months, locale] = await Promise.all([
    listExpenseMonths(captain),
    getLocale(),
  ]);

  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">
          Every expense dated in the month, on any charter or none. For one
          charter only, export from its page under{" "}
          <Link href="/app/charters" className="underline underline-offset-4">
            Charters
          </Link>
          .
        </p>
      </div>

      {months.length > 0 ? (
        <form action="/api/export/month" className="flex flex-col gap-4">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Month
            <select
              name="m"
              className="h-11 rounded-lg border border-input bg-background px-3 text-base font-normal"
            >
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonth(month, locale)}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" className="h-11">
            Export CSV
          </Button>
        </form>
      ) : (
        <p>No expenses yet, so there is nothing to export.</p>
      )}
    </div>
  );
}
