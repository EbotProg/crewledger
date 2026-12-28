import type { Metadata } from "next";

import { CrewForm } from "@/components/crew-form";
import { Badge } from "@/components/ui/badge";
import { requireCaptain } from "@/lib/auth-guards";
import { listCrew } from "@/lib/crew";
import { DEPARTMENT_LABELS } from "@/lib/expense-options";

export const metadata: Metadata = { title: "Crew · Crewledger" };

export default async function CrewPage() {
  const captain = await requireCaptain();
  const crew = await listCrew(captain);

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Crew</h1>
        <ul className="divide-y rounded-lg border bg-card">
          {crew.map((person) => (
            <li
              key={person.id}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3"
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
            </li>
          ))}
        </ul>
      </section>

      <section className="flex w-full max-w-md flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold">Add a crew member</h2>
          <p className="text-sm text-muted-foreground">
            No email is sent. Give them the email and password yourself.
          </p>
        </div>
        <CrewForm />
      </section>
    </div>
  );
}
