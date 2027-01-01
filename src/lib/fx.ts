import { z } from "zod";

import { COMMON_CURRENCIES } from "@/lib/currencies";

/** The rate could not be fetched. The message is safe to show to the user. */
export class FxError extends Error {}

const TIMEOUT_MS = 8000;

const rateResponse = z.object({
  date: z.iso.date(),
  rates: z.record(z.string(), z.number().positive()),
});

function apiUrl(path: string) {
  const base = process.env.FX_API_BASE;
  if (!base) throw new Error("FX_API_BASE is not set. See .env.example.");
  return `${base}/${path}`;
}

/**
 * How many units of `base` one unit of `currency` was worth on `date`.
 * On weekends and holidays the API returns the nearest earlier business day.
 */
export async function getFxRate(
  currency: string,
  base: string,
  date: string,
): Promise<{ rate: string; date: string }> {
  if (currency === base) return { rate: "1", date };

  // It can already be tomorrow for the crew while the API is still on today.
  const today = new Date().toISOString().slice(0, 10);
  const rateDate = date > today ? today : date;
  const query = new URLSearchParams({ base: currency, symbols: base });
  const url = apiUrl(`${rateDate}?${query}`);

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error(`FX API returned ${response.status}`);
    const { date: usedDate, rates } = rateResponse.parse(await response.json());
    const rate = rates[base]?.toFixed(8);
    if (!rate || Number(rate) === 0) throw new Error("FX API sent no rate");
    return { rate, date: usedDate };
  } catch (error) {
    console.error("FX rate lookup failed", error);
    throw new FxError(
      `Could not get the ${currency} exchange rate. Try again in a moment.`,
    );
  }
}

/**
 * Today's rates into `base`, for estimates without internet. Saving always
 * looks up the rate of the receipt's date.
 */
export async function getLatestRates(
  base: string,
): Promise<Record<string, string>> {
  try {
    const query = new URLSearchParams({ base });
    const response = await fetch(apiUrl(`latest?${query}`), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 3600 },
    });
    if (!response.ok) throw new Error(`FX API returned ${response.status}`);
    const { rates } = rateResponse.parse(await response.json());
    return Object.fromEntries(
      Object.entries(rates).map(([currency, rate]) => [
        currency,
        (1 / rate).toFixed(8),
      ]),
    );
  } catch (error) {
    console.error("Latest FX rates lookup failed", error);
    return {};
  }
}

/** Currencies for the form: the common ones first, then the rest. */
export async function getCurrencies(): Promise<string[]> {
  try {
    const response = await fetch(apiUrl("currencies"), {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 86400 },
    });
    if (!response.ok) throw new Error(`FX API returned ${response.status}`);
    const all = z.record(z.string(), z.string()).parse(await response.json());
    return [...new Set([...COMMON_CURRENCIES, ...Object.keys(all).sort()])];
  } catch (error) {
    console.error("Currency list lookup failed", error);
    return [...COMMON_CURRENCIES];
  }
}
