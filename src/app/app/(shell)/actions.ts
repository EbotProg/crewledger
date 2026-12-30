"use server";

import { and, eq, lt } from "drizzle-orm";

import { db } from "@/db";
import { membership } from "@/db/schema";
import { requireMember } from "@/lib/auth-guards";
import { seenUpToSchema } from "@/lib/notifications";

/** Marks everything up to the newest notification on screen as read. */
export async function markNotificationsSeen(newest: string) {
  const member = await requireMember();
  const parsed = seenUpToSchema.safeParse(newest);
  if (!parsed.success || parsed.data > new Date()) return;

  await db
    .update(membership)
    .set({ notificationsSeenAt: parsed.data })
    .where(
      and(
        eq(membership.userId, member.userId),
        eq(membership.vesselId, member.vesselId),
        lt(membership.notificationsSeenAt, parsed.data),
      ),
    );
}
