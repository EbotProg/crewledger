"use server";

import { and, eq, lt } from "drizzle-orm";

import { db } from "@/db";
import { membership } from "@/db/schema";
import { requireMember } from "@/lib/auth-guards";
import { markRead, seenUpToSchema, viewedSchema } from "@/lib/notifications";

/** Marks the notifications about expenses the member has just seen as read. */
export async function markExpensesViewed(expenseIds: string[]) {
  const member = await requireMember();
  const parsed = viewedSchema.safeParse(expenseIds);
  if (parsed.success) await markRead(member, parsed.data);
}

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
