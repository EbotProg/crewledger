import type { charter, expense, membership } from "@/db/schema";
import { formatDate } from "@/lib/format-date";

type Expense = typeof expense.$inferSelect;
export type ExpenseCategory = Expense["category"];
export type ExpenseStatus = Expense["status"];

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  food_provisions: "Food & provisions",
  beverages: "Beverages",
  fuel: "Fuel",
  port_marina: "Port & marina fees",
  activities: "Activities",
  guest_supplies: "Guest supplies & decor",
  laundry_cleaning: "Laundry & cleaning",
  maintenance_parts: "Maintenance & parts",
  crew: "Crew",
  other: "Other",
};

export const STATUS_LABELS: Record<ExpenseStatus, string> = {
  pending: "Pending",
  approved: "Approved",
  rejected: "Rejected",
};

export type Department = (typeof membership.$inferSelect)["department"];

export const DEPARTMENT_LABELS: Record<Department, string> = {
  bridge: "Bridge",
  interior: "Interior",
  galley: "Galley",
  deck: "Deck",
  engineering: "Engineering",
};

/** Members change only their own expenses, and only until they are reviewed. */
export function canChangeExpense(
  { createdById, status }: Pick<Expense, "createdById" | "status">,
  userId: string,
) {
  return createdById === userId && status === "pending";
}

/** Form and filter value for an expense that belongs to no charter. */
export const NO_CHARTER = "none";

type Charter = Pick<
  typeof charter.$inferSelect,
  "id" | "name" | "startDate" | "endDate"
>;

/** A charter as a choice in the expense form. */
export function charterOption(
  { id, name, startDate, endDate }: Charter,
  locale: string,
) {
  const dates = `${formatDate(startDate, locale)} – ${formatDate(endDate, locale)}`;
  return { id, label: `${name} · ${dates}` };
}
