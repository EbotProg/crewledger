import { asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { membership, user } from "@/db/schema";
import type { Member } from "@/lib/auth-guards";

/** Everyone on the member's vessel, the captain included. */
export async function listCrew(member: Member) {
  return db
    .select({
      id: membership.id,
      name: user.name,
      email: user.email,
      role: membership.role,
      department: membership.department,
    })
    .from(membership)
    .innerJoin(user, eq(user.id, membership.userId))
    .where(eq(membership.vesselId, member.vesselId))
    .orderBy(asc(membership.role), asc(user.name));
}
