import type { Member } from "@/lib/auth-guards";
import { findCurrentCharter, listChartersWithTotals } from "@/lib/charters";
import { charterOption, NO_CHARTER } from "@/lib/expense-options";
import { getCurrencies, getLatestRates } from "@/lib/fx";
import { getLocale } from "@/lib/locale";

/** Everything a phone needs to log expenses without internet. */
export async function getOfflineData(member: Member) {
  const [charters, currencies, rates, locale] = await Promise.all([
    listChartersWithTotals(member),
    getCurrencies(),
    getLatestRates(member.baseCurrency),
    getLocale(),
  ]);
  const current = findCurrentCharter(charters);
  return {
    userId: member.userId,
    vesselName: member.vesselName,
    baseCurrency: member.baseCurrency,
    locale,
    currencies,
    rates,
    charters: charters
      .filter(({ status }) => status === "active")
      .reverse()
      .map((charter) => charterOption(charter, locale)),
    defaultCharterId: current?.id ?? NO_CHARTER,
    currentCharter: current ?? null,
  };
}
export type OfflineData = Awaited<ReturnType<typeof getOfflineData>>;
