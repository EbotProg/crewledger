import { get } from "@vercel/blob";

import { getCurrentMember } from "@/lib/auth-guards";
import { getExpense } from "@/lib/expenses";

/** Serves an expense's receipt photo to members who may see the expense. */
export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/receipts/[id]">,
) {
  const member = await getCurrentMember();
  if (!member) return new Response("Not signed in.", { status: 401 });

  const { id } = await params;
  const row = await getExpense(member, id);
  if (!row?.expense.receiptUrl) return new Response("Not found.", { status: 404 });

  const receipt = await get(row.expense.receiptUrl, { access: "private" });
  if (receipt?.statusCode !== 200) {
    return new Response("Not found.", { status: 404 });
  }

  return new Response(receipt.stream, {
    headers: {
      "Content-Type": receipt.blob.contentType,
      // Safe to cache: receiptSrc() gives every uploaded photo its own address.
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
