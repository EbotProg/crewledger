import type { Metadata } from "next";

import { NewExpense } from "@/components/new-expense";
import { requireMember } from "@/lib/auth-guards";
import { findCurrentCharter, listCharters } from "@/lib/charters";
import { charterOption, NO_CHARTER } from "@/lib/expense-options";
import { getCurrencies } from "@/lib/fx";
import { receiptFolder } from "@/lib/receipts";
import { getLocale } from "@/lib/locale";

export const metadata: Metadata = { title: "Log expense · Crewledger" };

export default async function NewExpensePage({
  searchParams,
}: PageProps<"/app/expenses/new">) {
  const member = await requireMember();
  // Set when correcting an expense that is still waiting on the phone.
  const { unsent } = await searchParams;
  const [allCharters, currencies, locale] = await Promise.all([
    listCharters(member),
    getCurrencies(),
    getLocale(),
  ]);

  const charters = allCharters.filter(({ status }) => status === "active");

  return (
    <NewExpense
      unsentId={typeof unsent === "string" ? unsent : undefined}
      userId={member.userId}
      homeHref="/app"
      baseCurrency={member.baseCurrency}
      currencies={currencies}
      charters={charters.map((charter) => charterOption(charter, locale))}
      defaultCharterId={findCurrentCharter(charters)?.id ?? NO_CHARTER}
      uploadFolder={receiptFolder(member)}
      locale={locale}
    />
  );
}
