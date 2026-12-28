import type { Metadata } from "next";

import { requireMember } from "@/lib/auth-guards";

export const metadata: Metadata = { title: "Dashboard · Crewledger" };

export default async function DashboardPage() {
  const member = await requireMember();

  return (
    <div className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold tracking-tight">
        Welcome aboard, {member.userName}
      </h1>
      <p className="text-muted-foreground">
        You are signed in as {member.role} of {member.vesselName}. Base
        currency: {member.baseCurrency}.
      </p>
    </div>
  );
}
