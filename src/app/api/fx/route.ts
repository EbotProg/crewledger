import { type NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentMember } from "@/lib/auth-guards";
import { FxError, getFxRate } from "@/lib/fx";

const querySchema = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/),
  date: z.iso.date(),
});

/** Rate preview for the expense form. Saving looks the rate up again. */
export async function GET(request: NextRequest) {
  const member = await getCurrentMember();
  if (!member) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  const query = querySchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams),
  );
  if (!query.success) {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  try {
    const { currency, date } = query.data;
    return NextResponse.json(
      await getFxRate(currency, member.baseCurrency, date),
    );
  } catch (error) {
    if (!(error instanceof FxError)) throw error;
    return NextResponse.json({ error: error.message }, { status: 502 });
  }
}
