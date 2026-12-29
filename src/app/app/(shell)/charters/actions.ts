"use server";

import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { charter, charterStatusEnum, charterTopUp } from "@/db/schema";
import { type Member, requireCaptain } from "@/lib/auth-guards";
import { parseAmount } from "@/lib/money";
import {
  type ActionError,
  charterSchema,
  type CharterValues,
  topUpSchema,
  type TopUpValues,
} from "@/lib/validation";

/** Validates the form and reads the budget, for create and update. */
function prepareFields(captain: Member, values: CharterValues) {
  const parsed = charterSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };
  const { budget, ...fields } = parsed.data;
  const apaBudgetMinor = parseAmount(budget, captain.baseCurrency);
  if (apaBudgetMinor === null) return { error: "Enter a valid APA budget." };
  return { fields: { ...fields, apaBudgetMinor } };
}

export async function createCharter(
  values: CharterValues,
): Promise<ActionError> {
  const captain = await requireCaptain();

  const prepared = prepareFields(captain, values);
  if (!prepared.fields) return { error: prepared.error };

  const [created] = await db
    .insert(charter)
    .values({ ...prepared.fields, vesselId: captain.vesselId })
    .returning({ id: charter.id });

  redirect(`/app/charters/${created.id}`);
}

/** Closed charters have to be reopened first. Expenses are left as they are. */
export async function updateCharter(
  id: string,
  values: CharterValues,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  if (!z.uuid().safeParse(id).success) return { error: "Charter not found." };
  const prepared = prepareFields(captain, values);
  if (!prepared.fields) return { error: prepared.error };

  const [updated] = await db
    .update(charter)
    .set(prepared.fields)
    .where(
      and(
        eq(charter.id, id),
        eq(charter.vesselId, captain.vesselId),
        eq(charter.status, "active"),
      ),
    )
    .returning({ id: charter.id });
  if (!updated) return NOT_OPEN;

  revalidatePath(`/app/charters/${updated.id}`);
}

const NOT_OPEN = { error: "That charter is no longer open." };

/** The captain's own charters that may still change, limited to one id. */
function openCharter(captain: Member, id: string) {
  return db
    .select({ id: charter.id })
    .from(charter)
    .where(
      and(
        eq(charter.id, id),
        eq(charter.vesselId, captain.vesselId),
        eq(charter.status, "active"),
      ),
    );
}

export async function addTopUp(
  charterId: string,
  values: TopUpValues,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  const parsed = topUpSchema.safeParse(values);
  if (!parsed.success || !z.uuid().safeParse(charterId).success) {
    return { error: "Check the form and try again." };
  }
  const { amount, receivedOn, note } = parsed.data;
  const amountMinor = parseAmount(amount, captain.baseCurrency);
  if (amountMinor === null) return { error: "Enter a valid amount." };

  const [found] = await openCharter(captain, charterId);
  if (!found) return NOT_OPEN;

  await db.insert(charterTopUp).values({
    charterId: found.id,
    amountMinor,
    receivedOn,
    note: note || null,
    createdById: captain.userId,
  });

  revalidatePath(`/app/charters/${found.id}`);
}

export async function deleteTopUp(
  charterId: string,
  id: string,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  if (!z.uuid().safeParse(charterId).success || !z.uuid().safeParse(id).success) {
    return { error: "Top-up not found." };
  }

  const [deleted] = await db
    .delete(charterTopUp)
    .where(
      and(
        eq(charterTopUp.id, id),
        inArray(charterTopUp.charterId, openCharter(captain, charterId)),
      ),
    )
    .returning({ charterId: charterTopUp.charterId });
  if (!deleted) {
    return { error: "It may already be deleted, or the charter is closed." };
  }

  revalidatePath(`/app/charters/${deleted.charterId}`);
}

const statusInput = z.object({
  id: z.uuid(),
  status: z.enum(charterStatusEnum.enumValues),
});

/** Closing a charter stops new expenses from being logged to it. */
export async function setCharterStatus(
  id: string,
  status: "active" | "closed",
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  const parsed = statusInput.safeParse({ id, status });
  if (!parsed.success) return { error: "Charter not found." };

  const [updated] = await db
    .update(charter)
    .set({ status: parsed.data.status })
    .where(
      and(
        eq(charter.id, parsed.data.id),
        eq(charter.vesselId, captain.vesselId),
      ),
    )
    .returning({ id: charter.id });
  if (!updated) return { error: "Charter not found." };

  revalidatePath(`/app/charters/${updated.id}`);
}
