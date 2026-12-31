import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { ExpenseForm } from "@/components/expense-form";
import { requireMember } from "@/lib/auth-guards";
import { listCharters } from "@/lib/charters";
import {
  canChangeExpense,
  charterOption,
  NO_CHARTER,
} from "@/lib/expense-options";
import { getExpense } from "@/lib/expenses";
import { getCurrencies } from "@/lib/fx";
import { getLocale } from "@/lib/locale";
import { toAmountInput } from "@/lib/money";
import { receiptFolder, receiptSrc } from "@/lib/receipts";

export const metadata: Metadata = { title: "Edit expense · Crewledger" };

export default async function EditExpensePage({
  params,
}: PageProps<"/app/expenses/[id]/edit">) {
  const member = await requireMember();
  const row = await getExpense(member, (await params).id);
  if (!row) notFound();

  const { expense } = row;
  if (!canChangeExpense(expense, member.userId)) {
    redirect(`/app/expenses/${expense.id}`);
  }

  const [allCharters, currencies, locale] = await Promise.all([
    listCharters(member),
    getCurrencies(),
    getLocale(),
  ]);
  const charters = allCharters.filter(
    ({ id, status }) => status === "active" || id === expense.charterId,
  );

  return (
    <ExpenseForm
      baseCurrency={member.baseCurrency}
      // Keeps the saved currency on offer even if the rate service drops it.
      currencies={[...new Set([...currencies, expense.currency])]}
      charters={charters.map((charter) => charterOption(charter, locale))}
      defaultCharterId={NO_CHARTER}
      uploadFolder={receiptFolder(member)}
      locale={locale}
      editing={{
        id: expense.id,
        photo: receiptSrc(expense),
        values: {
          amount: toAmountInput(expense.amountMinor, expense.currency),
          currency: expense.currency,
          spentOn: expense.spentOn,
          category: expense.category,
          charterId: expense.charterId ?? NO_CHARTER,
          merchant: expense.merchant ?? "",
          note: expense.note ?? "",
          noReceiptReason: expense.noReceiptReason,
        },
      }}
    />
  );
}
