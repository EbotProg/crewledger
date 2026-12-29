"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { charter, charterStatusEnum } from "@/db/schema";
import { type Member, requireCaptain } from "@/lib/auth-guards";
import { parseAmount } from "@/lib/money";
import {
  type ActionError,
  charterSchema,
  type CharterValues,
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
  if (!updated) return { error: "That charter is no longer open." };

  revalidatePath(`/app/charters/${updated.id}`);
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
