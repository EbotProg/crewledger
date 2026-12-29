import Link from "next/link";

import type { CharterWithTotals } from "@/lib/charters";
import { formatDate } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type ActiveCharterCardProps = {
  charter: CharterWithTotals;
  baseCurrency: string;
  locale: string;
  /** Only captains can open the charter page. */
  linked: boolean;
};

export function ActiveCharterCard({
  charter,
  baseCurrency,
  locale,
  linked,
}: ActiveCharterCardProps) {
  const money = (amountMinor: number) =>
    formatMoney(amountMinor, baseCurrency, locale);

  // Over budget, the bar is full and shows how the spending is split.
  const total = Math.max(charter.total, charter.approved + charter.pending, 1);
  const width = (amountMinor: number) => `${(amountMinor / total) * 100}%`;

  const figures = [
    {
      label: charter.topUps > 0 ? "Total APA" : "Budget",
      amount: charter.total,
    },
    { label: "Approved", amount: charter.approved, dot: "bg-teal" },
    { label: "Pending", amount: charter.pending, dot: "bg-sand" },
    { label: "Remaining", amount: charter.remaining },
  ];

  return (
    <section
      aria-labelledby="active-charter"
      className="rounded-2xl bg-primary p-5 text-primary-foreground shadow-soft md:p-6"
    >
      <p className="text-xs font-medium tracking-wide text-primary-foreground/70 uppercase">
        Active charter
      </p>
      <h2
        id="active-charter"
        className="mt-1 text-xl font-semibold tracking-tight break-words"
      >
        {linked ? (
          <Link
            href={`/app/charters/${charter.id}`}
            className="underline-offset-4 hover:underline"
          >
            {charter.name}
          </Link>
        ) : (
          charter.name
        )}
      </h2>
      <p className="text-sm text-primary-foreground/70">
        {formatDate(charter.startDate, locale)} –{" "}
        {formatDate(charter.endDate, locale)}
      </p>

      <p className="mt-5 text-sm text-primary-foreground/70">Remaining</p>
      <p
        className={cn(
          "text-4xl font-bold tracking-tight tabular-nums",
          charter.remaining < 0 && "text-red-300",
        )}
      >
        {money(charter.remaining)}
      </p>

      <div
        role="img"
        aria-label={`${money(charter.approved)} approved and ${money(charter.pending)} pending of ${money(charter.total)}`}
        className="mt-4 flex h-3 overflow-hidden rounded-full bg-primary-foreground/15"
      >
        <div className="bg-teal" style={{ width: width(charter.approved) }} />
        <div className="bg-sand" style={{ width: width(charter.pending) }} />
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {figures.map(({ label, amount, dot }) => (
          <div key={label}>
            <dt className="flex items-center gap-1.5 text-xs text-primary-foreground/70">
              {dot && (
                <span
                  className={cn("size-2 rounded-full", dot)}
                  aria-hidden="true"
                />
              )}
              {label}
            </dt>
            <dd
              className={cn(
                "mt-0.5 text-base font-semibold tabular-nums",
                amount < 0 && "text-red-300",
              )}
            >
              {money(amount)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
