import { and, asc, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { charter, charterTopUp, expense, type expenseStatusEnum } from "@/db/schema";
import type { Member } from "@/lib/auth-guards";

type Status = (typeof expenseStatusEnum.enumValues)[number];

const charterColumns = {
  id: charter.id,
  name: charter.name,
  startDate: charter.startDate,
  endDate: charter.endDate,
  status: charter.status,
};

export async function listCharters(member: Member) {
  return db
    .select(charterColumns)
    .from(charter)
    .where(eq(charter.vesselId, member.vesselId))
    .orderBy(asc(charter.startDate));
}

function sumWithStatus(status: Status) {
  return sql<number>`coalesce(sum(${expense.amountBaseMinor}) filter (where ${expense.status} = ${status}), 0)`.mapWith(
    Number,
  );
}

/** A subquery: a second join would count every expense once per top-up. */
const topUpTotal = sql<number>`(select coalesce(sum(${charterTopUp.amountMinor}), 0) from ${charterTopUp} where ${charterTopUp.charterId} = ${charter.id})`;

/** Charters with their APA totals, in the vessel's base currency. */
async function selectWithTotals(member: Member, charterId?: string) {
  const rows = await db
    .select({
      ...charterColumns,
      budget: charter.apaBudgetMinor,
      topUps: topUpTotal.mapWith(Number),
      approved: sumWithStatus("approved"),
      pending: sumWithStatus("pending"),
    })
    .from(charter)
    .leftJoin(expense, eq(expense.charterId, charter.id))
    .where(
      and(
        eq(charter.vesselId, member.vesselId),
        charterId ? eq(charter.id, charterId) : undefined,
      ),
    )
    .groupBy(charter.id)
    .orderBy(desc(charter.startDate));

  // Pending counts as spent, so the balance never looks better than it is.
  return rows.map((row) => {
    const total = row.budget + row.topUps;
    return { ...row, total, remaining: total - row.approved - row.pending };
  });
}
export type CharterWithTotals = Awaited<
  ReturnType<typeof selectWithTotals>
>[number];

export async function listChartersWithTotals(member: Member) {
  return selectWithTotals(member);
}

/** One charter of the member's vessel, or null. */
export async function getCharter(member: Member, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const [found] = await selectWithTotals(member, id);
  return found ?? null;
}

/** Top-ups of a charter the caller has already checked, oldest first. */
export async function listTopUps(charterId: string) {
  return db
    .select({
      id: charterTopUp.id,
      amountMinor: charterTopUp.amountMinor,
      receivedOn: charterTopUp.receivedOn,
      note: charterTopUp.note,
    })
    .from(charterTopUp)
    .where(eq(charterTopUp.charterId, charterId))
    .orderBy(asc(charterTopUp.receivedOn), asc(charterTopUp.createdAt));
}

/** The open charter that is on now, else the next to start, else the last. */
export function findCurrentCharter<
  T extends { startDate: string; endDate: string; status: string },
>(charters: T[]): T | undefined {
  const today = new Date().toISOString().slice(0, 10);
  const open = charters
    .filter(({ status }) => status === "active")
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  return open.find(({ endDate }) => endDate >= today) ?? open.at(-1);
}
