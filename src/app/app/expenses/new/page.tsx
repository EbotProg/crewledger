import type { Metadata } from "next";

import { ExpenseForm } from "@/components/expense-form";
import { requireMember } from "@/lib/auth-guards";
import { charterOption, NO_CHARTER } from "@/lib/expense-options";
import { listCharters } from "@/lib/expenses";
import { getCurrencies } from "@/lib/fx";
import { receiptFolder } from "@/lib/receipts";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Log expense · Crewledger" };

export default async function NewExpensePage() {
  const member = await requireMember();
  const [allCharters, currencies, locale] = await Promise.all([
    listCharters(member),
    getCurrencies(),
    getLocale(),
  ]);

  // Preselect the charter that is on now, or else the next one to start.
  const charters = allCharters.filter(({ status }) => status === "active");
  const today = new Date().toISOString().slice(0, 10);
  const current =
    charters.find(({ endDate }) => endDate >= today) ?? charters.at(-1);

  return (
    <ExpenseForm
      baseCurrency={member.baseCurrency}
      currencies={currencies}
      charters={charters.map((charter) => charterOption(charter, locale))}
      defaultCharterId={current?.id ?? NO_CHARTER}
      uploadFolder={receiptFolder(member)}
      locale={locale}
    />
  );
}
