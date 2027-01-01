import { CircleAlert, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { BackLink } from "@/components/back-link";
import { DeleteExpenseButton } from "@/components/delete-expense-button";
import { NoReceipt } from "@/components/no-receipt";
import { MarkViewed } from "@/components/notifications";
import { ReviewButtons } from "@/components/review-buttons";
import { StatusBadge } from "@/components/status-badge";
import { UndoReviewButton } from "@/components/undo-review-button";
import { Button } from "@/components/ui/button";
import { requireMember } from "@/lib/auth-guards";
import {
  canChangeExpense,
  CATEGORY_LABELS,
  DEPARTMENT_LABELS,
} from "@/lib/expense-options";
import { getExpense } from "@/lib/expenses";
import { formatDate } from "@/lib/format-date";
import { formatMoney } from "@/lib/money";
import { receiptSrc } from "@/lib/receipts";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Expense · Crewledger" };

export default async function ExpensePage({
  params,
}: PageProps<"/app/expenses/[id]">) {
  const member = await requireMember();
  const row = await getExpense(member, (await params).id);
  if (!row) notFound();

  const { expense } = row;
  const locale = await getLocale();
  const isForeign = expense.currency !== member.baseCurrency;
  const photo = receiptSrc(expense);
  const isReviewed = expense.status !== "pending";
  const canChange = canChangeExpense(expense, member.userId);

  const details: [label: string, value: string | null | false][] = [
    [
      `In ${member.baseCurrency}`,
      isForeign
        ? formatMoney(expense.amountBaseMinor, member.baseCurrency, locale)
        : null,
    ],
    ["Date", formatDate(expense.spentOn, locale)],
    ["Category", CATEGORY_LABELS[expense.category]],
    ["Charter", row.charterName ?? "No charter (running cost)"],
    ["Merchant", expense.merchant],
    ["Note", expense.note],
    [
      "Exchange rate",
      isForeign
        ? `1 ${expense.currency} = ${Number(expense.fxRate)} ${member.baseCurrency}`
        : null,
    ],
    [
      "Logged by",
      row.department
        ? `${row.createdByName}, ${DEPARTMENT_LABELS[row.department]}`
        : row.createdByName,
    ],
    ["Reviewed by", isReviewed ? row.reviewerName : null],
    [
      "Reviewed on",
      isReviewed &&
        expense.reviewedAt &&
        formatDate(expense.reviewedAt.toISOString().slice(0, 10), locale),
    ],
  ];

  const title = expense.merchant ?? CATEGORY_LABELS[expense.category];
  const amount = formatMoney(expense.amountMinor, expense.currency, locale);

  return (
    <>
      <MarkViewed expenseIds={[expense.id]} />
      <BackLink href="/app/expenses" label="All expenses" />

      <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:items-start">
        {photo ? (
          <a
            href={photo}
            target="_blank"
            className="flex flex-col items-center gap-3 rounded-2xl border bg-card p-3 text-sm font-medium underline-offset-4 hover:underline"
          >
            {/* Needs the session cookie, which the image optimizer does not send. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photo}
              alt="Receipt"
              className="max-h-[28rem] min-h-40 w-full rounded-xl bg-sand object-contain md:max-h-[40rem]"
            />
            Open full size
          </a>
        ) : (
          <NoReceipt reason={expense.noReceiptReason} />
        )}

        <div className="rounded-2xl border bg-card p-5 md:p-6">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <h1 className="text-xl font-semibold tracking-tight break-words">
                {title}
              </h1>
              <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
                {amount}
              </p>
            </div>
            <StatusBadge status={expense.status} className="mt-1" />
          </div>

          {expense.rejectionReason && (
            <div className="mt-5 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl bg-destructive/10 p-4 text-destructive">
              <CircleAlert className="mt-0.5 size-5" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">Rejection reason</p>
                <p className="mt-0.5 text-sm break-words whitespace-pre-wrap">
                  {expense.rejectionReason}
                </p>
              </div>
            </div>
          )}

          <dl className="mt-5 divide-y border-t">
            {details.map(
              ([label, value]) =>
                value && (
                  <div
                    key={label}
                    className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3 py-3 text-sm"
                  >
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="font-medium break-words whitespace-pre-wrap">
                      {value}
                    </dd>
                  </div>
                ),
            )}
          </dl>

          {expense.status === "pending" && member.role === "captain" && (
            <div className="mt-5">
              <ReviewButtons
                id={expense.id}
                amountBaseMinor={expense.amountBaseMinor}
              />
            </div>
          )}

          {expense.status !== "pending" && member.role === "captain" && (
            <div className="mt-5">
              <UndoReviewButton
                id={expense.id}
                status={expense.status}
                editor={
                  expense.createdById === member.userId
                    ? "you"
                    : row.createdByName
                }
              />
            </div>
          )}

          {canChange && (
            <div className="mt-5 grid grid-cols-2 gap-3">
              <Button asChild variant="outline" className="h-12 text-base">
                <Link href={`/app/expenses/${expense.id}/edit`}>
                  <Pencil aria-hidden="true" />
                  Edit
                </Link>
              </Button>
              <DeleteExpenseButton
                id={expense.id}
                summary={`${title}, ${amount}`}
              />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
