/**
 * Fills the database in DATABASE_URL with demo data. Safe to run again: it
 * replaces the demo vessel and never touches other accounts.
 */
import { neon } from "@neondatabase/serverless";
import { del, list, put } from "@vercel/blob";
import { hashPassword } from "better-auth/crypto";
import { addDays, format } from "date-fns";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/neon-http";
import { ImageResponse } from "next/og.js";
import { createElement as h } from "react";

import { convertMinor, formatMoney } from "../lib/money.ts";
import * as schema from "./schema.ts";

const { account, charter, expense, membership, user, vessel } = schema;

const BASE_CURRENCY = "EUR";
const PASSWORD = "Demo1234!";

const people = {
  captain: ["Alex Moreau", "captain@demo.yacht", "captain", "bridge"],
  chef: ["Sam Rossi", "chef@demo.yacht", "crew", "galley"],
  stew: ["Robin Clarke", "chiefstew@demo.yacht", "crew", "interior"],
  engineer: ["Kim Larsen", "engineer@demo.yacht", "crew", "engineering"],
} as const;
type Person = keyof typeof people;

type Row = [
  person: Person,
  daysAgo: number,
  amountMinor: number,
  currency: string,
  category: (typeof expense.$inferSelect)["category"],
  merchant: string,
  status: (typeof expense.$inferSelect)["status"],
  rejectionReason?: string,
];

const charterExpenses: Row[] = [
  ["chef", 5, 184250, "EUR", "food_provisions", "Marché Forville", "approved"],
  ["stew", 5, 150000, "GBP", "beverages", "Berry Bros & Rudd", "approved"],
  ["engineer", 5, 942000, "EUR", "fuel", "Port Vauban Fuel", "approved"],
  ["stew", 5, 38500, "EUR", "guest_supplies", "Fleurs de Cannes", "approved"],
  ["captain", 4, 236000, "EUR", "port_marina", "Port Vauban", "approved"],
  [
    "chef",
    4,
    62000,
    "EUR",
    "food_provisions",
    "Poissonnerie Laurent",
    "approved",
  ],
  ["stew", 3, 189000, "USD", "activities", "Blue Coast Jetskis", "approved"],
  ["stew", 3, 94800, "EUR", "beverages", "Cave de la Croisette", "approved"],
  [
    "chef",
    2,
    47390,
    "EUR",
    "food_provisions",
    "Mercato Ventimiglia",
    "approved",
  ],
  ["captain", 2, 198000, "EUR", "port_marina", "Port Hercule", "approved"],
  ["stew", 2, 21500, "EUR", "laundry_cleaning", "Riviera Pressing", "pending"],
  [
    "chef",
    1,
    71840,
    "EUR",
    "food_provisions",
    "Marché de la Condamine",
    "pending",
  ],
  ["stew", 1, 64000, "GBP", "guest_supplies", "The White Company", "pending"],
  [
    "engineer",
    1,
    32000,
    "USD",
    "other",
    "Marine Supply Online",
    "rejected",
    "This is a running cost. Log it again without the charter.",
  ],
  [
    "chef",
    1,
    8900,
    "EUR",
    "food_provisions",
    "Boulangerie Paul",
    "rejected",
    "The total on the receipt is not readable.",
  ],
];

const runningCosts: Row[] = [
  [
    "engineer",
    12,
    128000,
    "GBP",
    "maintenance_parts",
    "ASAP Supplies",
    "approved",
  ],
  [
    "engineer",
    9,
    45600,
    "EUR",
    "maintenance_parts",
    "Accastillage Diffusion",
    "approved",
  ],
  ["stew", 8, 31250, "EUR", "crew", "Uniformes Marine", "approved"],
  ["captain", 7, 18900, "USD", "other", "Chart Updates Inc", "approved"],
  [
    "stew",
    1,
    15480,
    "EUR",
    "laundry_cleaning",
    "Metro Cash & Carry",
    "pending",
  ],
];

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. See .env.example.`);
  return value;
}

const db = drizzle(neon(requireEnv("DATABASE_URL")), { schema });
const fxBase = requireEnv("FX_API_BASE");
requireEnv("BLOB_READ_WRITE_TOKEN");

const day = (offset: number) =>
  format(addDays(new Date(), offset), "yyyy-MM-dd");

async function fetchRate(currency: string, date: string) {
  if (currency === BASE_CURRENCY) return "1";
  const response = await fetch(
    `${fxBase}/${date}?base=${currency}&symbols=${BASE_CURRENCY}`,
  );
  if (!response.ok) throw new Error(`FX API returned ${response.status}`);
  const { rates } = (await response.json()) as {
    rates: Record<string, number>;
  };
  return rates[BASE_CURRENCY].toFixed(8);
}

/** Draws a simple receipt, clearly marked as a sample. */
async function drawReceipt(merchant: string, date: string, total: string) {
  const line = { display: "flex", justifyContent: "space-between" };
  const image = new ImageResponse(
    h(
      "div",
      {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 36,
          padding: 56,
          fontSize: 32,
          backgroundColor: "#FDFCF8",
          color: "#222222",
        },
      },
      h("div", { style: { fontSize: 46 } }, merchant),
      h("div", { style: { color: "#777777" } }, "SAMPLE RECEIPT"),
      h("div", { style: line }, h("span", null, "Date"), h("span", null, date)),
      h("div", { style: { borderTop: "3px dashed #999999" } }),
      h(
        "div",
        { style: { ...line, fontSize: 44 } },
        h("span", null, "TOTAL"),
        h("span", null, total),
      ),
    ),
    { width: 640, height: 640 },
  );
  return Buffer.from(await image.arrayBuffer());
}

async function removeOldDemo() {
  const emails = Object.values(people).map(([, email]) => email);
  const oldVessels = await db
    .selectDistinct({ id: membership.vesselId })
    .from(membership)
    .innerJoin(user, eq(user.id, membership.userId))
    .where(inArray(user.email, emails));

  for (const { id } of oldVessels) {
    const { blobs } = await list({ prefix: `receipts/${id}/` });
    if (blobs.length > 0) await del(blobs.map(({ url }) => url));
    await db.batch([
      db.delete(expense).where(eq(expense.vesselId, id)),
      db.delete(charter).where(eq(charter.vesselId, id)),
      db.delete(membership).where(eq(membership.vesselId, id)),
      db.delete(vessel).where(eq(vessel.id, id)),
    ]);
  }
  await db.delete(user).where(inArray(user.email, emails));
}

async function seed() {
  await removeOldDemo();

  const vesselId = crypto.randomUUID();
  await db.insert(vessel).values({
    id: vesselId,
    name: "M/Y Aurora",
    baseCurrency: BASE_CURRENCY,
  });

  const passwordHash = await hashPassword(PASSWORD);
  const userIds = {} as Record<Person, string>;
  for (const [key, [name, email, role, department]] of Object.entries(people)) {
    const userId = crypto.randomUUID();
    userIds[key as Person] = userId;
    await db.batch([
      db.insert(user).values({ id: userId, name, email }),
      db.insert(account).values({
        id: crypto.randomUUID(),
        accountId: userId,
        providerId: "credential",
        userId,
        password: passwordHash,
      }),
      db.insert(membership).values({ userId, vesselId, role, department }),
    ]);
  }

  // Seven days around today, so the demo always has a charter under way.
  const [{ id: charterId }] = await db
    .insert(charter)
    .values({
      vesselId,
      name: "Smith family",
      startDate: day(-5),
      endDate: day(1),
      apaBudgetMinor: 4_000_000,
    })
    .returning({ id: charter.id });

  const rows = [
    ...charterExpenses.map((row) => ({ row, charterId })),
    ...runningCosts.map((row) => ({ row, charterId: null })),
  ];
  for (const { row, charterId } of rows) {
    const [
      person,
      daysAgo,
      amountMinor,
      currency,
      category,
      merchant,
      status,
      rejectionReason,
    ] = row;
    const spentOn = day(-daysAgo);
    const fxRate = await fetchRate(currency, spentOn);
    const receipt = await drawReceipt(
      merchant,
      spentOn,
      formatMoney(amountMinor, currency, "en-GB"),
    );
    const { url } = await put(
      `receipts/${vesselId}/${userIds[person]}/receipt.png`,
      receipt,
      { access: "private", addRandomSuffix: true, contentType: "image/png" },
    );
    const reviewed = status !== "pending";
    await db.insert(expense).values({
      vesselId,
      charterId,
      createdById: userIds[person],
      spentOn,
      amountMinor,
      currency,
      fxRate,
      amountBaseMinor: convertMinor(
        amountMinor,
        fxRate,
        currency,
        BASE_CURRENCY,
      ),
      category,
      merchant,
      receiptUrl: url,
      status,
      rejectionReason,
      reviewedById: reviewed ? userIds.captain : null,
      reviewedAt: reviewed ? new Date() : null,
    });
  }

  console.log(`Demo vessel ready with ${rows.length} expenses.`);
  console.log(`Log in as ${people.captain[1]} with ${PASSWORD}`);
}

await seed();
