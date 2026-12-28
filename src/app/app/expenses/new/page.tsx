import type { Metadata } from "next";

import { ExpenseForm } from "@/components/expense-form";
import { requireMember } from "@/lib/auth-guards";
import { findCurrentCharter, listCharters } from "@/lib/charters";
import { charterOption, NO_CHARTER } from "@/lib/expense-options";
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

  const charters = allCharters.filter(({ status }) => status === "active");

  return (
    <ExpenseForm
      baseCurrency={member.baseCurrency}
      currencies={currencies}
      charters={charters.map((charter) => charterOption(charter, locale))}
      defaultCharterId={findCurrentCharter(charters)?.id ?? NO_CHARTER}
      uploadFolder={receiptFolder(member)}
      locale={locale}
    />
  );
}
