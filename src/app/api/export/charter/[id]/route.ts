import type { NextRequest } from "next/server";

import { getCurrentMember } from "@/lib/auth-guards";
import { getCharter } from "@/lib/charters";
import { csvResponse } from "@/lib/csv";
import { charterReport } from "@/lib/reports";

/** "Smith Family" as "smith-family", safe for a file name. */
function toFileName(name: string) {
  const slug = name
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || "charter";
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext<"/api/export/charter/[id]">,
) {
  const member = await getCurrentMember();
  if (!member) return new Response("Not signed in.", { status: 401 });
  if (member.role !== "captain") {
    return new Response("Only the captain can export.", { status: 403 });
  }

  const charter = await getCharter(member, (await params).id);
  if (!charter) return new Response("Not found.", { status: 404 });

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;
  return csvResponse(
    await charterReport(member, charter.id, origin),
    `${toFileName(charter.name)}-${charter.startDate}.csv`,
  );
}
