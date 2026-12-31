"use server";

import { BlobNotFoundError, del, head } from "@vercel/blob";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";

import { db } from "@/db";
import { charter, expense } from "@/db/schema";
import { type Member, requireMember } from "@/lib/auth-guards";
import { NO_CHARTER } from "@/lib/expense-options";
import { FxError, getFxRate } from "@/lib/fx";
import { convertMinor, MAX_MINOR, parseAmount } from "@/lib/money";
import { receiptFolder } from "@/lib/receipts";
import {
  type ActionError,
  expenseSchema,
  type ExpenseValues,
} from "@/lib/validation";

const MISSING_RECEIPT = "The receipt photo is missing. Take it again.";
const NOT_CHANGEABLE =
  "This expense can no longer be changed. It may have been reviewed.";

type SavedExpense = typeof expense.$inferSelect;

/** An expense the member may still change: their own, and pending. */
function changeableBy(member: Member, id: string) {
  return and(
    eq(expense.id, id),
    eq(expense.vesselId, member.vesselId),
    eq(expense.createdById, member.userId),
    eq(expense.status, "pending"),
  );
}

/** Validates the form and works out the amounts, for create and update. */
async function prepareFields(
  member: Member,
  values: ExpenseValues,
  saved?: SavedExpense,
) {
  const parsed = expenseSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };

  const { amount, merchant, note, ...rest } = parsed.data;
  const { currency, spentOn } = rest;
  const charterId = rest.charterId === NO_CHARTER ? null : rest.charterId;
  const amountMinor = parseAmount(amount, currency);
  if (amountMinor === null) return { error: "Enter a valid amount." };

  // An expense may stay on its charter after that charter closes.
  if (charterId && charterId !== saved?.charterId) {
    const [found] = await db
      .select({ id: charter.id })
      .from(charter)
      .where(
        and(
          eq(charter.id, charterId),
          eq(charter.vesselId, member.vesselId),
          eq(charter.status, "active"),
        ),
      );
    if (!found) return { error: "That charter is no longer open." };
  }

  let fxRate: string;
  if (saved?.currency === currency && saved.spentOn === spentOn) {
    fxRate = saved.fxRate;
  } else {
    try {
      ({ rate: fxRate } = await getFxRate(
        currency,
        member.baseCurrency,
        spentOn,
      ));
    } catch (error) {
      if (error instanceof FxError) return { error: error.message };
      throw error;
    }
  }

  const amountBaseMinor = convertMinor(
    amountMinor,
    fxRate,
    currency,
    member.baseCurrency,
  );
  if (amountBaseMinor > MAX_MINOR) return { error: "The amount is too large." };

  return {
    fields: {
      ...rest,
      charterId,
      amountMinor,
      fxRate,
      amountBaseMinor,
      merchant: merchant || null,
      note: note || null,
    },
  };
}

/** The photo's address in our own store, or null if this member did not upload it. */
async function findReceipt(member: Member, uploadedUrl: string) {
  const url = z.url().safeParse(uploadedUrl);
  if (!url.success) return null;
  // Ask our store about the photo instead of trusting the browser's URL.
  const receipt = await head(url.data).catch((error: unknown) => {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  });
  return receipt?.pathname.startsWith(receiptFolder(member))
    ? receipt.url
    : null;
}

/**
 * The photo to save with an expense: null when a reason is given instead, or
 * undefined when it should have one but does not.
 */
async function chooseReceipt(
  member: Member,
  { noReceiptReason }: { noReceiptReason: string | null },
  uploadedUrl?: string,
  savedUrl?: string | null,
) {
  if (noReceiptReason) return null;
  if (!uploadedUrl) return savedUrl ?? undefined;
  return (await findReceipt(member, uploadedUrl)) ?? undefined;
}

/** A leftover photo is not worth failing a save or a delete for. */
async function deleteReceipt(url: string | null) {
  if (!url) return;
  await del(url).catch((error: unknown) => {
    console.error("Could not delete receipt photo", error);
  });
}

/** Needs either an uploaded photo or, in `values`, a reason for having none. */
export async function createExpense(
  values: ExpenseValues,
  uploadedUrl?: string,
): Promise<ActionError> {
  const member = await requireMember();

  const prepared = await prepareFields(member, values);
  if (!prepared.fields) return { error: prepared.error };
  const receiptUrl = await chooseReceipt(member, prepared.fields, uploadedUrl);
  if (receiptUrl === undefined) return { error: MISSING_RECEIPT };

  const [created] = await db
    .insert(expense)
    .values({
      ...prepared.fields,
      vesselId: member.vesselId,
      createdById: member.userId,
      receiptUrl,
    })
    .returning({ id: expense.id });

  redirect(`/app/expenses/${created.id}`);
}

/** Without `newUploadedUrl` the expense keeps its current photo. */
export async function updateExpense(
  id: string,
  values: ExpenseValues,
  newUploadedUrl?: string,
): Promise<ActionError> {
  const member = await requireMember();
  if (!z.uuid().safeParse(id).success) return { error: "Expense not found." };

  const [saved] = await db
    .select()
    .from(expense)
    .where(changeableBy(member, id));
  if (!saved) return { error: NOT_CHANGEABLE };

  const prepared = await prepareFields(member, values, saved);
  if (!prepared.fields) return { error: prepared.error };
  const receiptUrl = await chooseReceipt(
    member,
    prepared.fields,
    newUploadedUrl,
    saved.receiptUrl,
  );
  if (receiptUrl === undefined) return { error: MISSING_RECEIPT };

  // Checked again here: the captain may have reviewed it in the meantime.
  const [updated] = await db
    .update(expense)
    .set({ ...prepared.fields, receiptUrl })
    .where(changeableBy(member, id))
    .returning({ id: expense.id });
  if (!updated) return { error: NOT_CHANGEABLE };

  if (receiptUrl !== saved.receiptUrl) await deleteReceipt(saved.receiptUrl);

  redirect(`/app/expenses/${id}`);
}

/** Members can delete only their own expenses, and only while pending. */
export async function deleteExpense(id: string): Promise<ActionError> {
  const member = await requireMember();
  if (!z.uuid().safeParse(id).success) return { error: "Expense not found." };

  const [deleted] = await db
    .delete(expense)
    .where(changeableBy(member, id))
    .returning({ receiptUrl: expense.receiptUrl });
  if (!deleted) return { error: NOT_CHANGEABLE };

  await deleteReceipt(deleted.receiptUrl);

  redirect("/app/expenses");
}
