"use client";

import { Check } from "lucide-react";
import { type ComponentProps, useEffect, useState } from "react";

import { ExpenseForm } from "@/components/expense-form";
import { Button } from "@/components/ui/button";
import { getUnsent, type UnsentExpense, unsentLock } from "@/lib/phone-store";

type NewExpenseProps = Pick<
  ComponentProps<typeof ExpenseForm>,
  | "baseCurrency"
  | "currencies"
  | "charters"
  | "defaultCharterId"
  | "uploadFolder"
  | "locale"
  | "offlineRates"
> & {
  userId: string;
  /** An expense waiting on this phone, to correct instead of a new one. */
  unsentId?: string;
  homeHref: string;
};

/** Logs an expense, on the server or else on this phone. */
export function NewExpense({
  unsentId,
  homeHref,
  ...formProps
}: NewExpenseProps) {
  // Chosen here and not by the server, so that saving again cannot make two.
  const [id, setId] = useState(() => unsentId ?? crypto.randomUUID());
  const [isKept, setIsKept] = useState(false);
  const [unsent, setUnsent] = useState<UnsentExpense>();
  const { userId } = formProps;

  useEffect(() => {
    if (!unsentId) return;
    // Held while the form is open, so it is not sent half corrected.
    let close = () => {};
    const closed = new Promise<void>((resolve) => {
      close = resolve;
    });
    navigator.locks
      .request(unsentLock(unsentId), async () => {
        const found = await getUnsent(unsentId);
        // Gone when it was sent in the meantime.
        if (found?.userId !== userId) window.location.replace(homeHref);
        else setUnsent(found);
        await closed;
      })
      .catch(() => window.location.replace(homeHref));
    return () => close();
  }, [unsentId, userId, homeHref]);

  if (isKept) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 bg-sand px-6 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-teal text-teal-foreground">
          <Check className="size-7" aria-hidden="true" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">
          Saved on this phone
        </h1>
        <p className="max-w-sm text-muted-foreground">
          There is no internet right now. Open Crewledger when you are back
          online, and it is sent by itself. Keep the paper receipt until then.
        </p>
        <div className="mt-2 flex w-full max-w-xs flex-col gap-3">
          <Button
            className="h-12 text-base"
            onClick={() => window.location.assign(homeHref)}
          >
            Done
          </Button>
          {!unsentId && (
            <Button
              variant="outline"
              className="h-12 text-base"
              onClick={() => {
                setId(crypto.randomUUID());
                setIsKept(false);
              }}
            >
              Log another
            </Button>
          )}
        </div>
      </main>
    );
  }

  if (unsentId && !unsent) return null;

  return (
    <ExpenseForm
      {...formProps}
      key={id}
      newId={id}
      unsent={unsent}
      homeHref={homeHref}
      onKept={() => setIsKept(true)}
    />
  );
}
