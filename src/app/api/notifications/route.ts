import { getCurrentMember } from "@/lib/auth-guards";
import { getNotifications } from "@/lib/notifications";

/** Checked regularly by the open app, to show news without a reload. */
export async function GET() {
  const member = await getCurrentMember();
  if (!member) return new Response("Log in first.", { status: 401 });
  return Response.json(await getNotifications(member));
}
