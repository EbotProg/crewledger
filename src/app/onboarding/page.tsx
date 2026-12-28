import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LogoutButton } from "@/components/logout-button";
import { OnboardingForm } from "@/components/onboarding-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getMember, requireUser } from "@/lib/auth-guards";

export const metadata: Metadata = { title: "Set up your vessel · Crewledger" };

export default async function OnboardingPage() {
  const user = await requireUser();
  if (await getMember(user.id)) redirect("/app");

  return (
    <div className="theme-landing flex flex-1 flex-col bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>
              <h1>Set up your vessel</h1>
            </CardTitle>
            <CardDescription>
              Every expense is converted to the base currency.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <OnboardingForm />
          </CardContent>
        </Card>
        <LogoutButton />
      </main>
    </div>
  );
}
