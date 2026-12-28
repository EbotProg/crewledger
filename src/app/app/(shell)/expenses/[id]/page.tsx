import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { DeleteExpenseButton } from "@/components/delete-expense-button";
import { ReviewButtons } from "@/components/review-buttons";
import { StatusBadge } from "@/components/status-badge";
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
  const canChange = canChangeExpense(expense, member.userId);

  const details: [label: string, value: string | null][] = [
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
    ["Reviewed by", row.reviewerName],
    [
      "Reviewed on",
      expense.reviewedAt &&
        formatDate(expense.reviewedAt.toISOString().slice(0, 10), locale),
    ],
    ["Rejection reason", expense.rejectionReason],
  ];

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/app/expenses"
        className="text-sm text-muted-foreground underline underline-offset-4"
      >
        All expenses
      </Link>

      <div className="flex items-start justify-between gap-4">
        <div className="tabular-nums">
          <h1 className="text-3xl font-semibold tracking-tight">
            {formatMoney(expense.amountMinor, expense.currency, locale)}
          </h1>
          {isForeign && (
            <p className="text-muted-foreground">
              {formatMoney(
                expense.amountBaseMinor,
                member.baseCurrency,
                locale,
              )}
            </p>
          )}
        </div>
        <StatusBadge status={expense.status} />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <a href={photo} target="_blank" className="flex flex-col gap-2">
          {/* Needs the session cookie, which the image optimizer does not send. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt="Receipt"
            className="max-h-[32rem] w-full rounded-lg border bg-muted object-contain"
          />
          <span className="text-sm underline underline-offset-4">
            Open full size
          </span>
        </a>
        <dl className="divide-y self-start rounded-lg border bg-card px-4">
          {details.map(
            ([label, value]) =>
              value && (
                <div
                  key={label}
                  className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3 py-3"
                >
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="break-words whitespace-pre-wrap">{value}</dd>
                </div>
              ),
          )}
        </dl>
      </div>

      {expense.status === "pending" && member.role === "captain" && (
        <ReviewButtons
          id={expense.id}
          amountBaseMinor={expense.amountBaseMinor}
        />
      )}

      {canChange && (
        <div className="flex flex-col gap-3">
          <Button asChild variant="outline" className="h-11 px-4">
            <Link href={`/app/expenses/${expense.id}/edit`}>Edit expense</Link>
          </Button>
          <DeleteExpenseButton id={expense.id} />
        </div>
      )}
    </div>
  );
}
