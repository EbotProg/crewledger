import type { CharterWithTotals } from "@/lib/charters";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

type CharterSummaryProps = {
  charter: CharterWithTotals;
  baseCurrency: string;
  locale: string;
};

export function CharterSummary({
  charter,
  baseCurrency,
  locale,
}: CharterSummaryProps) {
  const figures = [
    {
      label: charter.topUps > 0 ? "Total APA" : "Budget",
      amount: charter.total,
    },
    { label: "Approved", amount: charter.approved },
    { label: "Pending", amount: charter.pending },
    { label: "Remaining", amount: charter.remaining },
  ];

  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {figures.map(({ label, amount }) => (
        <div key={label} className="rounded-lg border bg-card p-4">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "mt-1 text-lg font-semibold tabular-nums",
              amount < 0 && "text-destructive",
            )}
          >
            {formatMoney(amount, baseCurrency, locale)}
          </dd>
        </div>
      ))}
    </dl>
  );
}
