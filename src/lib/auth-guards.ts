import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { db } from "@/db";
import { membership, vessel } from "@/db/schema";
import { auth } from "@/lib/auth";

/** The signed-in user, or null. Cached for the duration of one request. */
export const getUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

/** The signed-in user's membership and vessel, or null. */
export const getMember = cache(async (userId: string) => {
  const [member] = await db
    .select({
      userId: membership.userId,
      role: membership.role,
      department: membership.department,
      notificationsSeenAt: membership.notificationsSeenAt,
      vesselId: vessel.id,
      vesselName: vessel.name,
      baseCurrency: vessel.baseCurrency,
    })
    .from(membership)
    .innerJoin(vessel, eq(vessel.id, membership.vesselId))
    .where(eq(membership.userId, userId));
  return member ?? null;
});

/** The signed-in member, or null. For route handlers, which must not redirect. */
export async function getCurrentMember() {
  const user = await getUser();
  return user && (await getMember(user.id));
}

export type Member = NonNullable<Awaited<ReturnType<typeof getMember>>>;

/** Sends signed-out visitors to the login page. */
export async function requireUser() {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

/** Also sends users without a vessel to onboarding. */
export async function requireMember() {
  const user = await requireUser();
  const member = await getMember(user.id);
  if (!member) redirect("/onboarding");
  return { ...member, userName: user.name };
}

/** Sends crew back to the dashboard. */
export async function requireCaptain() {
  const member = await requireMember();
  if (member.role !== "captain") redirect("/app");
  return member;
}
