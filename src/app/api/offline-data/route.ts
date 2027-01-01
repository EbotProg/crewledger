import { getCurrentMember } from "@/lib/auth-guards";
import { getOfflineData } from "@/lib/offline-data";

/** Saved on the phone by the open app, for when there is no internet. */
export async function GET() {
  const member = await getCurrentMember();
  if (!member) return new Response("Log in first.", { status: 401 });
  return Response.json(await getOfflineData(member));
}
