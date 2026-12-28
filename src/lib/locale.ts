import { headers } from "next/headers";

/** The visitor's preferred locale, from their browser. */
export async function getLocale(): Promise<string> {
  const preferred = (await headers())
    .get("accept-language")
    ?.split(",")[0]
    .split(";")[0]
    .trim();
  try {
    return Intl.getCanonicalLocales(preferred)[0] ?? "en-GB";
  } catch {
    return "en-GB";
  }
}
