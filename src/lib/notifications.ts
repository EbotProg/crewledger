import { and, desc, eq, isNotNull, ne } from "drizzle-orm";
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
  createdByName: user.name,
};

/** For the captain: what the crew logged. For crew: what was reviewed. */
async function listItems(member: Member, locale: string) {
  const isCaptain = member.role === "captain";
  const rows = await db
    .select(columns)
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .where(
      and(
        eq(expense.vesselId, member.vesselId),
        isCaptain
          ? ne(expense.createdById, member.userId)
          : and(
              eq(expense.createdById, member.userId),
              isNotNull(expense.reviewedAt),
            ),
      ),
    )
    .orderBy(desc(isCaptain ? expense.createdAt : expense.reviewedAt))
    .limit(SHOWN);

  return rows.map((row) => {
    const at = (!isCaptain && row.reviewedAt) || row.createdAt;
    const amount = formatMoney(row.amountMinor, row.currency, locale);
    const what = row.merchant || CATEGORY_LABELS[row.category];
    return {
      id: row.id,
      title: isCaptain
        ? `${row.createdByName} logged ${amount}`
        : `${amount} ${row.status}`,
      detail:
        row.rejectionReason && !isCaptain
          ? `${what}: ${row.rejectionReason}`
          : what,
      at: at.toISOString(),
      // Something the captain has already reviewed needs no attention.
      unread:
        at > member.notificationsSeenAt &&
        (!isCaptain || row.status === "pending"),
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

export const seenUpToSchema = z.iso.datetime().transform((at) => new Date(at));
