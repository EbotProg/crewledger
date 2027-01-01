import { and, desc, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { expense, user } from "@/db/schema";
import type { Member } from "@/lib/auth-guards";
import { CATEGORY_LABELS } from "@/lib/expense-options";
import { countPendingExpenses } from "@/lib/expenses";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/money";

const SHOWN = 20;

const columns = {
  id: expense.id,
  amountMinor: expense.amountMinor,
  currency: expense.currency,
  category: expense.category,
  merchant: expense.merchant,
  status: expense.status,
  rejectionReason: expense.rejectionReason,
  createdAt: expense.createdAt,
  reviewedAt: expense.reviewedAt,
  notificationReadAt: expense.notificationReadAt,
  createdByName: user.name,
};

/** For the captain: what the crew logged. For crew: what was decided or undone. */
function concerns(member: Member) {
  return and(
    eq(expense.vesselId, member.vesselId),
    member.role === "captain"
      ? ne(expense.createdById, member.userId)
      : and(
          eq(expense.createdById, member.userId),
          isNotNull(expense.reviewedAt),
        ),
  );
}

async function listItems(member: Member, locale: string) {
  const isCaptain = member.role === "captain";
  const rows = await db
    .select(columns)
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .where(concerns(member))
    .orderBy(desc(isCaptain ? expense.createdAt : expense.reviewedAt))
    .limit(SHOWN);

  return rows.map((row) => {
    const at = (!isCaptain && row.reviewedAt) || row.createdAt;
    const amount = formatMoney(row.amountMinor, row.currency, locale);
    const what = row.merchant || CATEGORY_LABELS[row.category];
    const isUndone = !isCaptain && row.status === "pending";
    return {
      id: row.id,
      title: isCaptain
        ? `${row.createdByName} logged ${amount}`
        : isUndone
          ? `${amount} is pending again`
          : `${amount} ${row.status}`,
      detail:
        row.rejectionReason && !isCaptain
          ? `${what}: ${row.rejectionReason}`
          : isUndone
            ? `${what}: the captain undid the decision, so you can correct it`
            : what,
      at: at.toISOString(),
      // What the captain has already decided, or undone, is no news to them.
      unread:
        at > member.notificationsSeenAt &&
        !(row.notificationReadAt && row.notificationReadAt >= at) &&
        (!isCaptain || row.reviewedAt === null),
    };
  });
}

/** What the bell shows, and the captain's number next to "Approvals". */
export async function getNotifications(member: Member) {
  const [items, pending] = await Promise.all([
    getLocale().then((locale) => listItems(member, locale)),
    member.role === "captain" ? countPendingExpenses(member) : 0,
  ]);
  return { pending, items };
}

/** Marks the notifications about these expenses as read. */
export async function markRead(member: Member, expenseIds: string[]) {
  await db
    .update(expense)
    .set({ notificationReadAt: new Date() })
    .where(
      and(
        concerns(member),
        inArray(expense.id, expenseIds),
        // After a decision the time is its creator's: see the schema.
        member.role === "captain" ? isNull(expense.reviewedAt) : undefined,
      ),
    );
}

export const viewedSchema = z.array(z.uuid()).min(1).max(SHOWN);
export const seenUpToSchema = z.iso.datetime().transform((at) => new Date(at));
