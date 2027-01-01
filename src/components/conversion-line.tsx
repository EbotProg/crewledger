"use client";

import { useEffect, useState } from "react";
import { z } from "zod";

import { formatDate } from "@/lib/format-date";
import { convertMinor, formatMoney, parseAmount } from "@/lib/money";

const quoteSchema = z.object({ rate: z.string(), date: z.string() });

type Quote = z.infer<typeof quoteSchema> & { query: string };

type ConversionLineProps = {
  amount: string;
  currency: string;
  baseCurrency: string;
  date: string;
  locale: string;
  /** Without internet: the last rates this phone knew. */
  offlineRates?: Record<string, string>;
};

/** Shows how the typed amount was understood and what it converts to. */
export function ConversionLine({
  amount,
  currency,
  baseCurrency,
  date,
  locale,
  offlineRates,
}: ConversionLineProps) {
  const [quote, setQuote] = useState<Quote>();
  const [failedQuery, setFailedQuery] = useState<string>();
  const isForeign = currency !== baseCurrency;
  const query = new URLSearchParams({ currency, date }).toString();

  useEffect(() => {
    if (!isForeign || !date || offlineRates) return;
    const controller = new AbortController();
    fetch(`/api/fx?${query}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`Rate lookup: ${response.status}`);
        setQuote({ ...quoteSchema.parse(await response.json()), query });
        setFailedQuery(undefined);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailedQuery(query);
      });
    return () => controller.abort();
  }, [isForeign, date, query, offlineRates]);

  const amountMinor = parseAmount(amount, currency);
  if (amountMinor === null) return null;

  const original = formatMoney(amountMinor, currency, locale);
  let text = original;
  if (isForeign && offlineRates) {
    const rate = offlineRates[currency];
    const estimate =
      rate &&
      formatMoney(
        convertMinor(amountMinor, rate, currency, baseCurrency),
        baseCurrency,
        locale,
      );
    text = estimate
      ? `${original}, about ${estimate}. The exact rate is set when it is sent.`
      : `${original}. The exchange rate is set when it is sent.`;
  } else if (isForeign && quote?.query === query) {
    const converted = convertMinor(
      amountMinor,
      quote.rate,
      currency,
      baseCurrency,
    );
    text = `${original} ≈ ${formatMoney(converted, baseCurrency, locale)} at the ${formatDate(quote.date, locale)} rate`;
  } else if (isForeign && failedQuery === query) {
    text = `${original} · exchange rate not available right now`;
  }

  return (
    <p aria-live="polite" className="text-sm text-muted-foreground">
      {text}
    </p>
  );
}
