import type { Metadata } from "next";
import Link from "next/link";

import { NoReceipt } from "@/components/no-receipt";
import { MarkViewed } from "@/components/notifications";
import { ReviewButtons } from "@/components/review-buttons";
import { requireCaptain } from "@/lib/auth-guards";
import { CATEGORY_LABELS, DEPARTMENT_LABELS } from "@/lib/expense-options";
import { listPendingExpenses } from "@/lib/expenses";
import { formatDate } from "@/lib/format-date";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/money";
import { receiptSrc } from "@/lib/receipts";

export const metadata: Metadata = { title: "Approvals · Crewledger" };

export default async function ApprovalsPage() {
  const captain = await requireCaptain();
  const [pending, locale] = await Promise.all([
    listPendingExpenses(captain),
    getLocale(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <MarkViewed expenseIds={pending.map((item) => item.id)} />
      <h1 className="text-2xl font-semibold tracking-tight">Approvals</h1>

      {pending.length === 0 && (
        <p className="text-muted-foreground">
          All caught up. No expenses waiting.
        </p>
      )}

      <ul className="grid gap-4 md:grid-cols-2">
        {pending.map((item) => {
          const photo = receiptSrc(item);
          return (
            <li
              key={item.id}
              className="flex flex-col gap-4 rounded-lg border bg-card p-4"
            >
              {!photo && <NoReceipt reason={item.noReceiptReason} />}
              <div className="flex gap-4">
                {photo && (
                  <a
                    href={photo}
                    target="_blank"
                    aria-label="Open the receipt photo"
                    className="shrink-0"
                  >
                    {/* Needs the session cookie, which the image optimizer does not send. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo}
                      alt="Receipt"
                      loading="lazy"
                      className="h-28 w-20 rounded-md border bg-muted object-cover"
                    />
                  </a>
                )}
                <div className="min-w-0 flex-1 text-sm text-muted-foreground">
                  <p className="text-lg font-semibold text-foreground tabular-nums">
                    {formatMoney(item.amountMinor, item.currency, locale)}
                  </p>
                  {item.currency !== captain.baseCurrency && (
                    <p className="tabular-nums">
                      {formatMoney(
                        item.amountBaseMinor,
                        captain.baseCurrency,
                        locale,
                      )}
                    </p>
                  )}
                  <p className="truncate text-foreground">
                    <Link
                      href={`/app/expenses/${item.id}`}
                      className="underline underline-offset-4"
                    >
                      {item.merchant ?? CATEGORY_LABELS[item.category]}
                    </Link>
                  </p>
                  <p>
                    {CATEGORY_LABELS[item.category]} ·{" "}
                    {formatDate(item.spentOn, locale)}
                  </p>
                  <p>
                    {item.createdByName}
                    {item.department &&
                      `, ${DEPARTMENT_LABELS[item.department]}`}
                  </p>
                  <p>{item.charterName ?? "No charter"}</p>
                </div>
              </div>
              {item.note && (
                <p className="text-sm break-words whitespace-pre-wrap">
                  {item.note}
                </p>
              )}
              <ReviewButtons
                id={item.id}
                amountBaseMinor={item.amountBaseMinor}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
