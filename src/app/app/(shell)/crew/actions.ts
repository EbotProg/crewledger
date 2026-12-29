"use server";

import { NeonDbError } from "@neondatabase/serverless";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { account, expense, membership, session, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { requireCaptain } from "@/lib/auth-guards";
import { findCrewUserId, findRemovedUserId } from "@/lib/crew";
import {
  type ActionError,
  crewEditSchema,
  crewSchema,
  type CrewValues,
} from "@/lib/validation";

const INVALID_FORM = { error: "Check the form and try again." };
const EMAIL_TAKEN = { error: "An account with this email already exists." };
const NOT_FOUND = { error: "This person is no longer in your crew." };

async function hashPassword(password: string) {
  const { password: hasher } = await auth.$context;
  return hasher.hash(password);
}

/** Batches throw the driver's error directly, not wrapped by Drizzle. */
function isEmailTaken(error: unknown) {
  return (
    error instanceof NeonDbError && error.constraint === "user_email_unique"
  );
}

/**
 * Creates a crew login. Better Auth's own sign-up would also sign the captain
 * in as the new crew member, so the rows it needs are written directly.
 */
export async function addCrewMember(
  values: CrewValues,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  const parsed = crewSchema.safeParse(values);
  if (!parsed.success) return INVALID_FORM;
  const { name, password, department } = parsed.data;
  // Better Auth looks emails up in lower case.
  const email = parsed.data.email.toLowerCase();

  const returningId = await findRemovedUserId(captain, email);
  const userId = returningId ?? crypto.randomUUID();
  const addLogin = db.insert(account).values({
    id: crypto.randomUUID(),
    accountId: userId,
    providerId: "credential",
    userId,
    password: await hashPassword(password),
  });

  try {
    // A batch is one transaction: no login is left behind without a vessel.
    if (returningId) {
      await db.batch([
        db.update(user).set({ name }).where(eq(user.id, userId)),
        db
          .update(membership)
          .set({ department })
          .where(eq(membership.userId, userId)),
        addLogin,
      ]);
    } else {
      await db.batch([
        db.insert(user).values({ id: userId, name, email }),
        addLogin,
        db.insert(membership).values({
          userId,
          vesselId: captain.vesselId,
          role: "crew",
          department,
        }),
      ]);
    }
  } catch (error) {
    if (isEmailTaken(error)) return EMAIL_TAKEN;
    throw error;
  }

  revalidatePath("/app/crew");
}

/** An empty password keeps the current one. */
export async function updateCrewMember(
  id: string,
  values: CrewValues,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  const parsed = crewEditSchema.safeParse(values);
  if (!parsed.success || !z.uuid().safeParse(id).success) return INVALID_FORM;
  const { name, email, password, department } = parsed.data;

  const userId = await findCrewUserId(captain, id);
  if (!userId) return NOT_FOUND;

  const updateDetails = [
    db
      .update(user)
      .set({ name, email: email.toLowerCase() })
      .where(eq(user.id, userId)),
    db.update(membership).set({ department }).where(eq(membership.id, id)),
  ] as const;

  try {
    if (password) {
      await db.batch([
        ...updateDetails,
        db
          .update(account)
          .set({ password: await hashPassword(password) })
          .where(
            and(
              eq(account.userId, userId),
              eq(account.providerId, "credential"),
            ),
          ),
        // Devices signed in with the old password have to log in again.
        db.delete(session).where(eq(session.userId, userId)),
      ]);
    } else {
      await db.batch(updateDetails);
    }
  } catch (error) {
    if (isEmailTaken(error)) return EMAIL_TAKEN;
    throw error;
  }

  revalidatePath("/app/crew");
}

/**
 * Takes away the login. Someone who logged expenses keeps their name and
 * department in the database, because the vessel's accounts refer to them.
 */
export async function removeCrewMember(
  id: string,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  if (!z.uuid().safeParse(id).success) return NOT_FOUND;
  const userId = await findCrewUserId(captain, id);
  if (!userId) return NOT_FOUND;

  const removeLogin = [
    db.delete(session).where(eq(session.userId, userId)),
    db.delete(account).where(eq(account.userId, userId)),
  ] as const;

  const expenses = await db.$count(expense, eq(expense.createdById, userId));
  if (expenses > 0) {
    await db.batch(removeLogin);
  } else {
    await db.batch([
      ...removeLogin,
      db.delete(membership).where(eq(membership.id, id)),
      db.delete(user).where(eq(user.id, userId)),
    ]);
  }

  revalidatePath("/app/crew");
}
