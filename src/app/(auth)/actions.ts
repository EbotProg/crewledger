"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import {
  type ActionError,
  loginSchema,
  type LoginValues,
  signupSchema,
  type SignupValues,
} from "@/lib/validation";

export async function signUp(values: SignupValues): Promise<ActionError> {
  const parsed = signupSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };

  try {
    await auth.api.signUpEmail({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    if (!(error instanceof APIError)) throw error;
    const emailTaken = String(error.body?.code).startsWith(
      "USER_ALREADY_EXISTS",
    );
    return {
      error: emailTaken
        ? "An account with this email already exists. Log in instead."
        : "Could not create your account. Try again.",
    };
  }

  redirect("/onboarding");
}

export async function logIn(values: LoginValues): Promise<ActionError> {
  const parsed = loginSchema.safeParse(values);
  if (!parsed.success) return { error: "Check the form and try again." };

  try {
    await auth.api.signInEmail({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    if (!(error instanceof APIError)) throw error;
    return {
      error:
        error.body?.code === "INVALID_EMAIL_OR_PASSWORD"
          ? "Wrong email or password."
          : "Could not log you in. Try again.",
    };
  }

  redirect("/app");
}

export async function logOut() {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
