import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SignupForm } from "@/components/signup-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getUser } from "@/lib/auth-guards";

export const metadata: Metadata = { title: "Sign up · Crewledger" };

export default async function SignupPage() {
  if (await getUser()) redirect("/app");

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Create your account</h1>
        </CardTitle>
        <CardDescription>
          For captains. Crew get their login from the captain. Already have an
          account?{" "}
          <Link href="/login" className="underline underline-offset-4">
            Log in
          </Link>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <SignupForm />
      </CardContent>
    </Card>
  );
}
