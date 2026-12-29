import { getCurrentMember } from "@/lib/auth-guards";
import { countPendingExpenses } from "@/lib/expenses";

/** The number next to "Approvals" in the menu, for captains only. */
export async function GET() {
  const member = await getCurrentMember();
  if (!member) return new Response("Log in first.", { status: 401 });
  if (member.role !== "captain") {
    return new Response("Only the captain can see this.", { status: 403 });
  }
  return Response.json({ count: await countPendingExpenses(member) });
}
