import { z } from "zod";

import { COMMON_CURRENCIES } from "@/lib/currencies";
import {
  CATEGORY_LABELS,
  type Department,
  DEPARTMENT_LABELS,
  type ExpenseCategory,
  NO_CHARTER,
} from "@/lib/expense-options";
import { parseAmount } from "@/lib/money";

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

const departments = Object.keys(DEPARTMENT_LABELS) as Department[];

export const crewSchema = signupSchema.extend({
  department: z.enum(departments, "Choose a department."),
});
export type CrewValues = z.infer<typeof crewSchema>;

/** Editing leaves the password alone when the field is empty. */
export const crewEditSchema = crewSchema.extend({
  password: z
    .string()
    .max(PASSWORD_MAX_LENGTH, `Use at most ${PASSWORD_MAX_LENGTH} characters.`)
    .refine(
      (password) => password === "" || password.length >= PASSWORD_MIN_LENGTH,
      `Use at least ${PASSWORD_MIN_LENGTH} characters.`,
    ),
});

export const vesselSchema = z.object({
  name: z.string().trim().min(1, "Enter the vessel's name.").max(100),
  baseCurrency: z.enum(COMMON_CURRENCIES, "Choose a currency."),
});
export type VesselValues = z.infer<typeof vesselSchema>;

export const charterSchema = z
  .object({
    name: z.string().trim().min(1, "Enter a name.").max(100),
    startDate: z.iso.date("Enter the first day."),
    endDate: z.iso.date("Enter the last day."),
    // The Server Action parses it, because decimals depend on the currency.
    budget: z.string().min(1, "Enter the APA budget."),
  })
  .refine(({ startDate, endDate }) => endDate >= startDate, {
    path: ["endDate"],
    message: "The last day is before the first day.",
  });
export type CharterValues = z.infer<typeof charterSchema>;

function pastDate(message: string) {
  return z.iso.date(message).refine(
    // One day of slack: crew can be in a time zone ahead of the server.
    (date) => Date.parse(date) <= Date.now() + 24 * 60 * 60 * 1000,
    "The date is in the future.",
  );
}

export const topUpSchema = z.object({
  // The Server Action parses it, because decimals depend on the currency.
  amount: z.string().min(1, "Enter the amount."),
  receivedOn: pastDate("Enter the day it was received."),
  note: z.string().trim().max(200, "Use at most 200 characters."),
});
export type TopUpValues = z.infer<typeof topUpSchema>;

const categories = Object.keys(CATEGORY_LABELS) as ExpenseCategory[];

export const expenseSchema = z
  .object({
    amount: z.string().min(1, "Enter the amount."),
    currency: z.string().regex(/^[A-Z]{3}$/, "Choose a currency."),
    spentOn: pastDate("Enter the date on the receipt."),
    category: z.enum(categories, "Choose a category."),
    charterId: z.union([z.uuid(), z.literal(NO_CHARTER)], "Choose a charter."),
    merchant: z.string().trim().max(120, "Use at most 120 characters."),
    note: z.string().trim().max(1000, "Use at most 1000 characters."),
    /** Null when there is a photo of the receipt. */
    noReceiptReason: z
      .string()
      .trim()
      .min(1, "Say why there is no receipt.")
      .max(300, "Use at most 300 characters.")
      .nullable(),
  })
  .refine(
    ({ amount, currency }) =>
      !/^[A-Z]{3}$/.test(currency) || parseAmount(amount, currency) !== null,
    { path: ["amount"], message: "Enter a valid amount, like 1500.00." },
  );
export type ExpenseValues = z.infer<typeof expenseSchema>;

export const rejectionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "Enter a reason.")
    .max(500, "Use at most 500 characters."),
});
export type RejectionValues = z.infer<typeof rejectionSchema>;

/** What a Server Action returns when it does not redirect. */
export type ActionError = { error: string };
