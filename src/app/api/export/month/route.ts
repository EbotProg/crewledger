import type { NextRequest } from "next/server";

import { getCurrentMember } from "@/lib/auth-guards";
import { csvResponse } from "@/lib/csv";
import { monthSchema } from "@/lib/expenses";
import { monthReport } from "@/lib/reports";

export async function GET(request: NextRequest) {
  const member = await getCurrentMember();
  if (!member) return new Response("Not signed in.", { status: 401 });
  if (member.role !== "captain") {
    return new Response("Only the captain can export.", { status: 403 });
  }

  const month = monthSchema.safeParse(request.nextUrl.searchParams.get("m"));
  if (!month.success) {
    return new Response("Choose a month, like ?m=2027-01.", { status: 400 });
  }

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;
  return csvResponse(
    await monthReport(member, month.data, origin),
    `expenses-${month.data}.csv`,
  );
}
