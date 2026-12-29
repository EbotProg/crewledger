import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/back-link";
import { CharterStatusButton } from "@/components/charter-status-button";
import { CharterSummary } from "@/components/charter-summary";
import { CharterTopUps } from "@/components/charter-top-ups";
import { EditCharterDialog } from "@/components/edit-charter-dialog";
import { ExpenseList } from "@/components/expense-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireCaptain } from "@/lib/auth-guards";
import { getCharter, listTopUps } from "@/lib/charters";
import { listExpenses } from "@/lib/expenses";
import { formatDate } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";
import { toAmountInput } from "@/lib/money";

export const metadata: Metadata = { title: "Charter · Crewledger" };

export default async function CharterPage({
  params,
}: PageProps<"/app/charters/[id]">) {
  const captain = await requireCaptain();
  const charter = await getCharter(captain, (await params).id);
  if (!charter) notFound();

  const [expenses, topUps, locale] = await Promise.all([
    listExpenses(captain, { charter: charter.id }),
    listTopUps(charter.id),
    getLocale(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <BackLink href="/app/charters" label="All charters" />
        {charter.status === "active" && (
          <EditCharterDialog
            id={charter.id}
            values={{
              name: charter.name,
              startDate: charter.startDate,
              endDate: charter.endDate,
              budget: toAmountInput(charter.budget, captain.baseCurrency),
            }}
            baseCurrency={captain.baseCurrency}
          />
        )}
      </div>

      <div>
        <div className="flex items-start justify-between gap-4">
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight break-words">
            {charter.name}
          </h1>
          <Badge variant={charter.status === "active" ? "default" : "outline"}>
            {charter.status === "active" ? "Active" : "Closed"}
          </Badge>
        </div>
        <p className="text-muted-foreground">
          {formatDate(charter.startDate, locale)} –{" "}
          {formatDate(charter.endDate, locale)}
        </p>
      </div>

      <CharterSummary
        charter={charter}
        baseCurrency={captain.baseCurrency}
        locale={locale}
      />

      <CharterTopUps
        charter={charter}
        topUps={topUps}
        baseCurrency={captain.baseCurrency}
        locale={locale}
      />

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-semibold">Expenses</h2>
          <Button asChild variant="outline" className="h-11 px-4">
            <a href={`/api/export/charter/${charter.id}`}>Export CSV</a>
          </Button>
        </div>
        {expenses.length > 0 ? (
          <ExpenseList
            expenses={expenses}
            baseCurrency={captain.baseCurrency}
            locale={locale}
            showCreator
          />
        ) : (
          <p className="text-muted-foreground">
            Nothing logged to this charter yet.
          </p>
        )}
      </section>

      <CharterStatusButton id={charter.id} status={charter.status} />
    </div>
  );
}
