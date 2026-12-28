import type { Metadata } from "next";

import { CharterForm } from "@/components/charter-form";
import { requireCaptain } from "@/lib/auth-guards";

export const metadata: Metadata = { title: "New charter · Crewledger" };

export default async function NewCharterPage() {
  const captain = await requireCaptain();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold tracking-tight">New charter</h1>
      <CharterForm baseCurrency={captain.baseCurrency} />
    </div>
  );
}
