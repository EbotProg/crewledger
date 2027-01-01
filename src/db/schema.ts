import { sql } from "drizzle-orm";
import {
  boolean,
  char,
  check,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["captain", "crew"]);

export const departmentEnum = pgEnum("department", [
  "bridge",
  "interior",
  "galley",
  "deck",
  "engineering",
]);

export const charterStatusEnum = pgEnum("charter_status", ["active", "closed"]);

export const expenseCategoryEnum = pgEnum("expense_category", [
  "food_provisions",
  "beverages",
  "fuel",
  "port_marina",
  "activities",
  "guest_supplies",
  "laundry_cleaning",
  "maintenance_parts",
  "crew",
  "other",
]);

export const expenseStatusEnum = pgEnum("expense_status", [
  "pending",
  "approved",
  "rejected",
]);

const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

const updatedAt = () =>
  timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** Rows are managed by Better Auth. */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** Better Auth sessions, one row per signed-in device. */
export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

/** Better Auth credentials; holds the password hash. */
export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", {
      withTimezone: true,
    }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
      withTimezone: true,
    }),
    scope: text("scope"),
    password: text("password"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

/** Required by Better Auth. */
export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const vessel = pgTable("vessel", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  baseCurrency: char("base_currency", { length: 3 }).notNull(),
  createdAt: createdAt(),
});

export const membership = pgTable(
  "membership",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // Unique: one vessel per user in the MVP.
    userId: text("user_id")
      .notNull()
      .unique()
      .references(() => user.id),
    vesselId: uuid("vessel_id")
      .notNull()
      .references(() => vessel.id),
    role: roleEnum("role").notNull(),
    department: departmentEnum("department").notNull(),
    /** Anything newer than this is unread in the notification bell. */
    notificationsSeenAt: timestamp("notifications_seen_at", {
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
    createdAt: createdAt(),
  },
  (table) => [index("membership_vessel_id_idx").on(table.vesselId)],
);

export const charter = pgTable(
  "charter",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vesselId: uuid("vessel_id")
      .notNull()
      .references(() => vessel.id),
    name: text("name").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    /** Minor units of the vessel's base currency. */
    apaBudgetMinor: integer("apa_budget_minor").notNull(),
    status: charterStatusEnum("status").notNull().default("active"),
    createdAt: createdAt(),
  },
  (table) => [
    index("charter_vessel_id_idx").on(table.vesselId),
    check(
      "charter_dates_in_order",
      sql`${table.endDate} >= ${table.startDate}`,
    ),
  ],
);

/** Extra APA the guests paid in after the original budget. */
export const charterTopUp = pgTable(
  "charter_top_up",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    charterId: uuid("charter_id")
      .notNull()
      .references(() => charter.id, { onDelete: "cascade" }),
    /** Minor units of the vessel's base currency. */
    amountMinor: integer("amount_minor").notNull(),
    receivedOn: date("received_on").notNull(),
    note: text("note"),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    createdAt: createdAt(),
  },
  (table) => [
    index("charter_top_up_charter_id_idx").on(table.charterId),
    check("charter_top_up_amount_positive", sql`${table.amountMinor} > 0`),
  ],
);

export const expense = pgTable(
  "expense",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    vesselId: uuid("vessel_id")
      .notNull()
      .references(() => vessel.id),
    /** Null means a running cost that belongs to no charter. */
    charterId: uuid("charter_id").references(() => charter.id),
    createdById: text("created_by_id")
      .notNull()
      .references(() => user.id),
    /** Date on the receipt. */
    spentOn: date("spent_on").notNull(),
    /** Minor units of `currency`. */
    amountMinor: integer("amount_minor").notNull(),
    currency: char("currency", { length: 3 }).notNull(),
    /** 1 unit of `currency` = fxRate units of the vessel's base currency. */
    fxRate: numeric("fx_rate", { precision: 18, scale: 8 }).notNull(),
    /** Minor units of the vessel's base currency. */
    amountBaseMinor: integer("amount_base_minor").notNull(),
    category: expenseCategoryEnum("category").notNull(),
    merchant: text("merchant"),
    note: text("note"),
    /** Null means there is no receipt, for the reason given. */
    receiptUrl: text("receipt_url"),
    noReceiptReason: text("no_receipt_reason"),
    status: expenseStatusEnum("status").notNull().default("pending"),
    rejectionReason: text("rejection_reason"),
    reviewedById: text("reviewed_by_id").references(() => user.id),
    /** Also set when a decision is undone: pending with a time means undone. */
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    /**
     * When the latest notification about this expense was read by seeing the
     * expense itself: the captain's until the review, its creator's after it.
     */
    notificationReadAt: timestamp("notification_read_at", {
      withTimezone: true,
    }),
    createdAt: createdAt(),
  },
  (table) => [
    index("expense_vessel_id_spent_on_idx").on(table.vesselId, table.spentOn),
    index("expense_charter_id_idx").on(table.charterId),
    index("expense_created_by_id_idx").on(table.createdById),
    check(
      "expense_receipt_or_reason",
      sql`(${table.receiptUrl} is null) <> (${table.noReceiptReason} is null)`,
    ),
  ],
);
