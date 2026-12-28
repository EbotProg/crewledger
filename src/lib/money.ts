/** Largest value a Postgres integer column holds. */
export const MAX_MINOR = 2_147_483_647;

/** Decimal places of a rate, matching the numeric(18,8) column. */
const RATE_DECIMALS = 8;

/** Number of minor-unit digits, e.g. 2 for EUR and 0 for JPY. */
export function currencyDecimals(currency: string): number {
  const { maximumFractionDigits } = new Intl.NumberFormat("en", {
    style: "currency",
    currency,
  }).resolvedOptions();
  return maximumFractionDigits ?? 2;
}

/**
 * Reads a typed amount as minor units, or null if it is not a clear amount.
 * Accepts both 1,234.56 and 1.234,56. A lone separator followed by three
 * digits is a thousands separator, so 1,500 is fifteen hundred.
 */
export function parseAmount(input: string, currency: string): number | null {
  const text = input.replace(/[\s']/g, "");
  const decimals = currencyDecimals(currency);

  let whole = text;
  let fraction = "";
  const decimalPart = /^(.*)([.,])(\d{1,2})$/.exec(text);
  if (decimalPart) {
    [, whole, , fraction] = decimalPart;
    // The decimal separator cannot also group thousands.
    if (whole.includes(decimalPart[2])) return null;
  }
  if (fraction.length > decimals) return null;
  if (!/^(\d+|\d{1,3}(,\d{3})+|\d{1,3}(\.\d{3})+)$/.test(whole)) return null;

  const minor = Number(
    whole.replace(/[.,]/g, "") + fraction.padEnd(decimals, "0"),
  );
  return minor > 0 && minor <= MAX_MINOR ? minor : null;
}

/** Minor units as text for the amount field, e.g. 150000 GBP as "1500.00". */
export function toAmountInput(amountMinor: number, currency: string): string {
  const decimals = currencyDecimals(currency);
  return (amountMinor / 10 ** decimals).toFixed(decimals);
}

/** Converts minor units exactly, rounding half up. */
export function convertMinor(
  amountMinor: number,
  rate: string,
  from: string,
  to: string,
): number {
  const ten = BigInt(10);
  const two = BigInt(2);
  const [whole, fraction = ""] = rate.split(".");
  const scaledRate = BigInt(whole + fraction.padEnd(RATE_DECIMALS, "0"));
  const numerator =
    BigInt(amountMinor) * scaledRate * ten ** BigInt(currencyDecimals(to));
  const denominator = ten ** BigInt(RATE_DECIMALS + currencyDecimals(from));
  return Number((numerator * two + denominator) / (denominator * two));
}

export function formatMoney(
  amountMinor: number,
  currency: string,
  locale: string,
): string {
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(
    amountMinor / 10 ** currencyDecimals(currency),
  );
}
