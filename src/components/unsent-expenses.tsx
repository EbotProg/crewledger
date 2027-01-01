"use client";

import { CloudOff } from "lucide-react";
import { useEffect, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS } from "@/lib/expense-options";
import { formatDate } from "@/lib/format-date";
import { formatMoney, parseAmount } from "@/lib/money";
import {
  deleteUnsent,
  listUnsent,
  onUnsentChange,
  type UnsentExpense,
  unsentLock,
} from "@/lib/phone-store";

/** The person's expenses that are only on this phone, kept up to date. */
export function useUnsent(userId: string): UnsentExpense[] {
  const [items, setItems] = useState<UnsentExpense[]>([]);

  useEffect(() => {
    let isCurrent = true;
    const load = () =>
      listUnsent(userId).then(
        (found) => isCurrent && setItems(found),
        // No storage on this phone, so nothing can be waiting.
        () => undefined,
      );
    void load();
    const stop = onUnsentChange(load);
    return () => {
      isCurrent = false;
      stop();
    };
  }, [userId]);

  return items;
}

type UnsentExpensesProps = {
  userId: string;
  locale: string;
  /** The form's address, to which the expense's id is added. */
  editHref: string;
};

/** What still has to be sent. Shows nothing when there is nothing. */
export function UnsentExpenses({
  userId,
  locale,
  editHref,
}: UnsentExpensesProps) {
  const items = useUnsent(userId);
  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="unsent"
      className="mb-5 rounded-2xl border border-dashed border-input bg-card p-4"
    >
      <h2 id="unsent" className="flex items-center gap-2 font-semibold">
        <CloudOff className="size-5" aria-hidden="true" />
        Waiting to send ({items.length})
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Saved on this phone. Keep Crewledger open when you have internet, and
        they are sent by themselves.
      </p>
      <ul className="mt-3 divide-y border-t">
        {items.map(({ id, values, problem }) => {
          const title = values.merchant || CATEGORY_LABELS[values.category];
          const amount = formatMoney(
            parseAmount(values.amount, values.currency) ?? 0,
            values.currency,
            locale,
          );
          return (
            <li key={id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-medium">{title}</p>
                  <p className="text-sm text-muted-foreground">
                    {formatDate(values.spentOn, locale)}
                  </p>
                </div>
                <p className="font-semibold tabular-nums">{amount}</p>
              </div>
              {problem && (
                <p className="mt-1 text-sm text-destructive">
                  Not sent: {problem}
                </p>
              )}
              <div className="mt-2 flex gap-2">
                <Button asChild variant="outline" className="h-11 px-4">
                  <a href={`${editHref}${id}`}>Edit</a>
                </Button>
                <DeleteUnsentButton id={id} summary={`${title}, ${amount}`} />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function DeleteUnsentButton({ id, summary }: { id: string; summary: string }) {
  function onConfirm() {
    // Waits if it is being sent right now; then there is nothing to delete.
    void navigator.locks.request(unsentLock(id), () => deleteUnsent(id));
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" className="h-11 px-4 text-destructive">
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this expense?</AlertDialogTitle>
          <AlertDialogDescription>
            {summary}. It was never sent, so this phone has the only copy. This
            can&apos;t be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11">Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            className="h-11"
            onClick={onConfirm}
          >
            Delete expense
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
