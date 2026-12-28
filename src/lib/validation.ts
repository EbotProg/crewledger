import { z } from "zod";

import { COMMON_CURRENCIES } from "@/lib/currencies";

export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

const email = z.email("Enter a valid email address.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const signupSchema = z.object({
  name: z.string().trim().min(1, "Enter your name.").max(100),
  email,
  password: z
    .string()
    .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
    .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`),
});
export type SignupValues = z.infer<typeof signupSchema>;

export const vesselSchema = z.object({
  name: z.string().trim().min(1, "Enter the vessel's name.").max(100),
  baseCurrency: z.enum(COMMON_CURRENCIES, "Choose a currency."),
});
export type VesselValues = z.infer<typeof vesselSchema>;

/** What a Server Action returns when it does not redirect. */
export type ActionError = { error: string };
