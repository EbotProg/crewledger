"use server";

import { NeonDbError } from "@neondatabase/serverless";
import { revalidatePath } from "next/cache";

import { db } from "@/db";
import { account, membership, user } from "@/db/schema";
import { auth } from "@/lib/auth";
import { requireCaptain } from "@/lib/auth-guards";
import {
  type ActionError,
  crewSchema,
  type CrewValues,
} from "@/lib/validation";

/**
 * Creates a crew login. Better Auth's own sign-up would also sign the captain
 * in as the new crew member, so the rows it needs are written directly.
 */
export async function addCrewMember(
  values: CrewValues,
): Promise<ActionError | undefined> {
  const captain = await requireCaptain();

  const parsed = crewSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };
  const { name, email, password, department } = parsed.data;

  const { password: hasher } = await auth.$context;
  const passwordHash = await hasher.hash(password);
  const userId = crypto.randomUUID();

  try {
    // A batch is one transaction: no login is left behind without a vessel.
    await db.batch([
      // Better Auth looks emails up in lower case.
      db.insert(user).values({ id: userId, name, email: email.toLowerCase() }),
      db.insert(account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      }),
      db.insert(membership).values({
        userId,
        vesselId: captain.vesselId,
        role: "crew",
        department,
      }),
    ]);
  } catch (error) {
    // Batches throw the driver's error directly, not wrapped by Drizzle.
    if (
      error instanceof NeonDbError &&
      error.constraint === "user_email_unique"
    ) {
      return { error: "An account with this email already exists." };
    }
    throw error;
  }

  revalidatePath("/app/crew");
}
