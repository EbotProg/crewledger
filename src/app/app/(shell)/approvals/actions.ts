"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { expense } from "@/db/schema";
import { requireCaptain } from "@/lib/auth-guards";
import { type ActionError, rejectionSchema } from "@/lib/validation";

const targetSchema = z.object({
  id: z.uuid(),
  /** The base amount on the captain's screen when they decided. */
  seenAmount: z.number().int(),
});
type ReviewTarget = z.infer<typeof targetSchema>;

async function review(
  target: ReviewTarget,
  decision:
    | { status: "approved" }
    | { status: "rejected"; rejectionReason: string },
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();
  const parsed = targetSchema.safeParse(target);
  if (!parsed.success) return { error: "Expense not found." };

  // Only a pending expense with the amount the captain saw: the crew can edit
  // it up to this moment, and another device may have reviewed it already.
  const [reviewed] = await db
    .update(expense)
    .set({
      ...decision,
      reviewedById: captain.userId,
      reviewedAt: new Date(),
    })
    .where(
      and(
        eq(expense.id, parsed.data.id),
        eq(expense.vesselId, captain.vesselId),
        eq(expense.status, "pending"),
        eq(expense.amountBaseMinor, parsed.data.seenAmount),
      ),
    )
    .returning({ id: expense.id });
  if (!reviewed) {
    return {
      error: "This expense has changed. Reload the page and check it again.",
    };
  }

  revalidatePath("/app", "layout");
}

export async function approveExpense(target: ReviewTarget) {
  return review(target, { status: "approved" });
}

export async function rejectExpense(
  target: ReviewTarget,
  reason: string,
): Promise<ActionError | undefined> {
  const parsed = rejectionSchema.safeParse({ reason });
  if (!parsed.success) return { error: "Enter a reason." };
  return review(target, {
    status: "rejected",
    rejectionReason: parsed.data.reason,
  });
}
