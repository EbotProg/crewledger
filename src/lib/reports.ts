import { and, asc, eq, type SQL } from "drizzle-orm";

import { db } from "@/db";
import { charter, expense, membership, user } from "@/db/schema";
import type { Member } from "@/lib/auth-guards";
import {
  CATEGORY_LABELS,
  DEPARTMENT_LABELS,
  STATUS_LABELS,
} from "@/lib/expense-options";
import { inMonth } from "@/lib/expenses";
import { toAmountInput } from "@/lib/money";

const COLUMNS = [
  "date",
  "crew_member",
  "department",
  "category",
  "merchant",
  "note",
  "amount",
  "currency",
  "fx_rate",
  "amount_base",
  "base_currency",
  "status",
  "charter",
  "receipt_url",
  "no_receipt_reason",
];

/** Report rows, header first. Rejected expenses are included, marked as such. */
async function reportRows(
  captain: Member,
  filter: SQL | undefined,
  origin: string,
) {
  const rows = await db
    .select({
      expense,
      crewMember: user.name,
      department: membership.department,
      charterName: charter.name,
    })
    .from(expense)
    .innerJoin(user, eq(user.id, expense.createdById))
    .leftJoin(membership, eq(membership.userId, expense.createdById))
    .leftJoin(charter, eq(charter.id, expense.charterId))
    .where(and(eq(expense.vesselId, captain.vesselId), filter))
    .orderBy(asc(expense.spentOn), asc(expense.createdAt));

  const { baseCurrency } = captain;
  return [
    COLUMNS,
    ...rows.map(({ expense: item, crewMember, department, charterName }) => [
      item.spentOn,
      crewMember,
      department ? DEPARTMENT_LABELS[department] : "",
      CATEGORY_LABELS[item.category],
      item.merchant ?? "",
      item.note ?? "",
      toAmountInput(item.amountMinor, item.currency),
      item.currency,
      item.fxRate,
      toAmountInput(item.amountBaseMinor, baseCurrency),
      baseCurrency,
      STATUS_LABELS[item.status],
      charterName ?? "",
      // Photos are private, so link to the app, which checks who is asking.
      item.receiptUrl ? `${origin}/api/receipts/${item.id}` : "",
      item.noReceiptReason ?? "",
    ]),
  ];
}

export async function charterReport(
  captain: Member,
  charterId: string,
  origin: string,
) {
  return reportRows(captain, eq(expense.charterId, charterId), origin);
}

/** Every expense dated in the month (yyyy-MM), on any charter or none. */
export async function monthReport(
  captain: Member,
  month: string,
  origin: string,
) {
  return reportRows(captain, inMonth(month), origin);
}
