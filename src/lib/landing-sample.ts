/** Illustrative figures for the product mock-ups on the landing page. Not real data. */

export const sampleConversionLine = "≈ €1,742.10 at today's rate";

export const sampleApa = {
  charter: "Smith family · Jan 10–17",
  budgetRounded: "€40,000",
  spent: "€21,742.10",
  remaining: "€18,257.90",
  percentSpent: 54,
  recent: [
    { merchant: "Marché Forville", category: "Food & provisions", amount: "€612.40", status: "Approved" },
    { merchant: "Port Vauban", category: "Port & marina fees", amount: "€1,180.00", status: "Approved" },
    { merchant: "Blue Coast Jetskis", category: "Activities", amount: "$1,890.00", status: "Pending" },
    { merchant: "Cave de la Croisette", category: "Beverages", amount: "€948.00", status: "Pending" },
  ],
  // Spend per charter day in EUR; adds up to `spent`. Days still to come are 0.
  dailySpend: [
    { day: "10", amount: 6480.0, today: false },
    { day: "11", amount: 3912.4, today: false },
    { day: "12", amount: 4270.5, today: false },
    { day: "13", amount: 2189.2, today: false },
    { day: "14", amount: 4890.0, today: true },
    { day: "15", amount: 0, today: false },
    { day: "16", amount: 0, today: false },
    { day: "17", amount: 0, today: false },
  ],
} as const;

export const sampleReport = {
  expenses: 42,
  receipts: 42,
  fileName: "smith-jan-10-17.csv",
} as const;
