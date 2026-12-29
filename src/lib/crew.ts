import { and, asc, eq, notExists } from "drizzle-orm";

import { db } from "@/db";
import { account, membership, user } from "@/db/schema";
import type { Member } from "@/lib/auth-guards";

/**
 * Everyone on the member's vessel who can log in, the captain included.
 * People who were removed have no login; only their expenses still name them.
 */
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
    .innerJoin(
      account,
      and(eq(account.userId, user.id), eq(account.providerId, "credential")),
    )
    .where(eq(membership.vesselId, member.vesselId))
    .orderBy(asc(membership.role), asc(user.name));
}

export type CrewPerson = Awaited<ReturnType<typeof listCrew>>[number];

/** The user id of someone the captain may edit or remove: never a captain. */
export async function findCrewUserId(captain: Member, membershipId: string) {
  const [person] = await db
    .select({ userId: membership.userId })
    .from(membership)
    .where(
      and(
        eq(membership.id, membershipId),
        eq(membership.vesselId, captain.vesselId),
        eq(membership.role, "crew"),
      ),
    );
  return person?.userId;
}

/** The user id of someone removed from this vessel earlier, by email. */
export async function findRemovedUserId(captain: Member, email: string) {
  const [person] = await db
    .select({ userId: user.id })
    .from(user)
    .innerJoin(membership, eq(membership.userId, user.id))
    .where(
      and(
        eq(user.email, email),
        eq(membership.vesselId, captain.vesselId),
        eq(membership.role, "crew"),
        notExists(
          db
            .select({ id: account.id })
            .from(account)
            .where(eq(account.userId, user.id)),
        ),
      ),
    );
  return person?.userId;
}
