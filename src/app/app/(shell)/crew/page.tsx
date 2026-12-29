import type { Metadata } from "next";

import { AddCrewDialog } from "@/components/add-crew-dialog";
import { CrewActions } from "@/components/crew-actions";
import { Badge } from "@/components/ui/badge";
import { requireCaptain } from "@/lib/auth-guards";
import { listCrew } from "@/lib/crew";
import { DEPARTMENT_LABELS } from "@/lib/expense-options";

export const metadata: Metadata = { title: "Crew · Crewledger" };

export default async function CrewPage() {
  const captain = await requireCaptain();
  const crew = await listCrew(captain);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Crew</h1>
        <AddCrewDialog />
      </div>
      <ul className="divide-y rounded-lg border bg-card">
        {crew.map((person) => (
          <li
            key={person.id}
            className="grid min-h-17 grid-cols-[minmax(0,1fr)_auto_2.75rem] items-center gap-2 py-3 pr-2 pl-4"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{person.name}</p>
              <p className="truncate text-sm text-muted-foreground">
                {person.email}
              </p>
            </div>
            <Badge
              variant={person.role === "captain" ? "default" : "secondary"}
            >
              {person.role === "captain"
                ? "Captain"
                : DEPARTMENT_LABELS[person.department]}
            </Badge>
            {person.role === "crew" && <CrewActions person={person} />}
          </li>
        ))}
      </ul>
    </div>
  );
}
