"use server";

import { redirect } from "next/navigation";

import { db } from "@/db";
import { membership, vessel } from "@/db/schema";
import { getMember, requireUser } from "@/lib/auth-guards";
import {
  type ActionError,
  vesselSchema,
  type VesselValues,
} from "@/lib/validation";

export async function createVessel(values: VesselValues): Promise<ActionError> {
  const user = await requireUser();
  if (await getMember(user.id)) redirect("/app");

  const parsed = vesselSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };

  const vesselId = crypto.randomUUID();
  // A batch is one transaction. If a double submit gets past the check above,
  // the unique user_id fails it and no orphan vessel is left behind.
  await db.batch([
    db.insert(vessel).values({ id: vesselId, ...parsed.data }),
    db.insert(membership).values({
      userId: user.id,
      vesselId,
      role: "captain",
      department: "bridge",
    }),
  ]);

  redirect("/app");
}
