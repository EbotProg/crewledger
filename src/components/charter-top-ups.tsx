import { AddTopUpDialog } from "@/components/add-top-up-dialog";
import { DeleteTopUpButton } from "@/components/delete-top-up-button";
import type { CharterWithTotals, listTopUps } from "@/lib/charters";
import { formatDate } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";

type CharterTopUpsProps = {
  charter: CharterWithTotals;
  topUps: Awaited<ReturnType<typeof listTopUps>>;
  baseCurrency: string;
  locale: string;
};

/** How the total APA is made up: the original budget, then each top-up. */
export function CharterTopUps({
  charter,
  topUps,
  baseCurrency,
  locale,
}: CharterTopUpsProps) {
  const isOpen = charter.status === "active";
  const money = (amountMinor: number) =>
    formatMoney(amountMinor, baseCurrency, locale);

  return (
    <section aria-labelledby="apa" className="flex flex-col gap-3">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h2 id="apa" className="text-lg font-semibold">
          APA received
        </h2>
        {isOpen && (
          <AddTopUpDialog charterId={charter.id} baseCurrency={baseCurrency} />
        )}
      </div>
      <ul className="divide-y rounded-lg border bg-card">
        <li className="flex min-h-14 items-center justify-between gap-3 px-4 py-2">
          <p className="font-medium">Original budget</p>
          <p className="font-semibold tabular-nums">{money(charter.budget)}</p>
        </li>
        {topUps.map(({ id, amountMinor, receivedOn, note }) => {
          const date = formatDate(receivedOn, locale);
          return (
            <li
              key={id}
              className="flex min-h-14 items-center gap-2 py-2 pr-2 pl-4"
            >
              <div className="min-w-0 flex-1">
                <p className="font-medium">Top-up</p>
                <p className="text-sm break-words text-muted-foreground">
                  {note ? `${date} · ${note}` : date}
                </p>
              </div>
              <p className={isOpen ? "font-semibold tabular-nums" : "pr-2 font-semibold tabular-nums"}>
                + {money(amountMinor)}
              </p>
              {isOpen && (
                <DeleteTopUpButton
                  charterId={charter.id}
                  id={id}
                  summary={`${money(amountMinor)}, ${date}`}
                />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
