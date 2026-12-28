"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { charter, charterStatusEnum } from "@/db/schema";
import { requireCaptain } from "@/lib/auth-guards";
import { parseAmount } from "@/lib/money";
import {
  type ActionError,
  charterSchema,
  type CharterValues,
} from "@/lib/validation";

export async function createCharter(
  values: CharterValues,
): Promise<ActionError> {
  const captain = await requireCaptain();

  const parsed = charterSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };
  const { budget, ...fields } = parsed.data;
  const apaBudgetMinor = parseAmount(budget, captain.baseCurrency);
  if (apaBudgetMinor === null) return { error: "Enter a valid APA budget." };

  const [created] = await db
    .insert(charter)
    .values({ ...fields, apaBudgetMinor, vesselId: captain.vesselId })
    .returning({ id: charter.id });

  redirect(`/app/charters/${created.id}`);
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
