import type { Metadata } from "next";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireCaptain } from "@/lib/auth-guards";
import { listChartersWithTotals } from "@/lib/charters";
import { formatDate } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Charters · Crewledger" };

export default async function ChartersPage() {
  const captain = await requireCaptain();
  const [charters, locale] = await Promise.all([
    listChartersWithTotals(captain),
    getLocale(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Charters</h1>
        <Button asChild className="h-11 px-4">
          <Link href="/app/charters/new">New charter</Link>
        </Button>
      </div>

      {charters.length > 0 ? (
        <ul className="divide-y rounded-lg border bg-card">
          {charters.map((charter) => (
            <li key={charter.id}>
              <Link
                href={`/app/charters/${charter.id}`}
                className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-4 py-3 hover:bg-muted/50"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{charter.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(charter.startDate, locale)} –{" "}
                    {formatDate(charter.endDate, locale)}
                  </p>
                  {charter.status === "closed" && (
                    <Badge variant="outline" className="mt-1">
                      Closed
                    </Badge>
                  )}
                </div>
                <div className="text-right tabular-nums">
                  <p
                    className={cn(
                      "font-semibold",
                      charter.remaining < 0 && "text-destructive",
                    )}
                  >
                    {formatMoney(
                      charter.remaining,
                      captain.baseCurrency,
                      locale,
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    left of{" "}
                    {formatMoney(charter.budget, captain.baseCurrency, locale)}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">
          No charters yet. Create one so the crew can log expenses to it.
        </p>
      )}
    </div>
  );
}
