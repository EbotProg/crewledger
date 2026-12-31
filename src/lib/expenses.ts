import { addMonths, format, parseISO } from "date-fns";
import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";

import { db } from "@/db";
import {
  charter,
  expense,
  expenseStatusEnum,
  membership,
  user,
} from "@/db/schema";
import type { Member } from "@/lib/auth-guards";
import { NO_CHARTER } from "@/lib/expense-options";

/** A month as yyyy-MM. */
export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

/** Unknown or malformed filters are ignored rather than shown as errors. */
export const expenseFiltersSchema = z.object({
  month: monthSchema.optional().catch(undefined),
  status: z.enum(expenseStatusEnum.enumValues).optional().catch(undefined),
  charter: z
    .union([z.uuid(), z.literal(NO_CHARTER)])
    .optional()
    .catch(undefined),
});
export type ExpenseFilters = z.infer<typeof expenseFiltersSchema>;

/** Captains see the whole vessel, crew only what they logged themselves. */
function visibleTo(member: Member) {
  return and(
    eq(expense.vesselId, member.vesselId),
    member.role === "captain"
      ? undefined
      : eq(expense.createdById, member.userId),
  );
}

export function inMonth(month: string) {
  const start = `${month}-01`;
  const end = format(addMonths(parseISO(start), 1), "yyyy-MM-dd");
  return and(gte(expense.spentOn, start), lt(expense.spentOn, end));
}

const listColumns = {
  id: expense.id,
  spentOn: expense.spentOn,
  amountMinor: expense.amountMinor,
  currency: expense.currency,
  amountBaseMinor: expense.amountBaseMinor,
  category: expense.category,
  merchant: expense.merchant,
  status: expense.status,
  createdByName: user.name,
  charterName: charter.name,
};

export async function listExpenses(member: Member, filters: ExpenseFilters) {
  return db
    .select(listColumns)
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .leftJoin(charter, eq(charter.id, expense.charterId))
    .where(
      and(
        visibleTo(member),
        filters.month ? inMonth(filters.month) : undefined,
        filters.status ? eq(expense.status, filters.status) : undefined,
        filters.charter === NO_CHARTER
          ? isNull(expense.charterId)
          : filters.charter
            ? eq(expense.charterId, filters.charter)
            : undefined,
      ),
    )
    .orderBy(desc(expense.spentOn), desc(expense.createdAt));
}
export type ExpenseListItem = Awaited<ReturnType<typeof listExpenses>>[number];

/** How many expenses the member can see, whatever the filters. */
export async function countExpenses(member: Member) {
  return db.$count(expense, visibleTo(member));
}

/** The member's own latest expenses, for the dashboard. */
export async function listMyRecentExpenses(member: Member) {
  return db
    .select(listColumns)
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .leftJoin(charter, eq(charter.id, expense.charterId))
    .where(
      and(
        eq(expense.vesselId, member.vesselId),
        eq(expense.createdById, member.userId),
      ),
    )
    .orderBy(desc(expense.createdAt))
    .limit(5);
}

/** How many expenses are waiting for the captain. */
export async function countPendingExpenses(captain: Member) {
  return db.$count(
    expense,
    and(eq(expense.vesselId, captain.vesselId), eq(expense.status, "pending")),
  );
}

/** Everything on the vessel waiting for the captain, newest first. */
export async function listPendingExpenses(captain: Member) {
  return db
    .select({
      ...listColumns,
      note: expense.note,
      receiptUrl: expense.receiptUrl,
      noReceiptReason: expense.noReceiptReason,
      department: membership.department,
    })
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .leftJoin(membership, eq(membership.userId, expense.createdById))
    .leftJoin(charter, eq(charter.id, expense.charterId))
    .where(
      and(
        eq(expense.vesselId, captain.vesselId),
        eq(expense.status, "pending"),
      ),
    )
    .orderBy(desc(expense.createdAt));
}

/** Months that have expenses, newest first, as yyyy-MM. */
export async function listExpenseMonths(member: Member) {
  const month = sql<string>`to_char(${expense.spentOn}, 'YYYY-MM')`;
  const rows = await db
    .selectDistinct({ month })
    .from(expense)
    .where(visibleTo(member))
    .orderBy(desc(month));
  return rows.map((row) => row.month);
}

/** One expense, or null if it does not exist or the member may not see it. */
export async function getExpense(member: Member, id: string) {
  if (!z.uuid().safeParse(id).success) return null;

  const reviewer = alias(user, "reviewer");
  const [row] = await db
    .select({
      expense,
      charterName: charter.name,
      createdByName: user.name,
      department: membership.department,
      reviewerName: reviewer.name,
    })
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .leftJoin(membership, eq(membership.userId, expense.createdById))
    .leftJoin(charter, eq(charter.id, expense.charterId))
    .leftJoin(reviewer, eq(reviewer.id, expense.reviewedById))
    .where(and(visibleTo(member), eq(expense.id, id)));
  return row ?? null;
}
