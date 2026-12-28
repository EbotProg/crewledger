# Lovable prompts (paste one per message)

Free plan: 5 build credits a day. Send prompt 1 on Dec 28, prompts 2–3 on Dec 29.
Fix small things by hand in the export, not with more credits.

---

## Prompt 1 — Landing page + expense entry (Dec 28)

Build a front-end-only React app with Tailwind CSS and shadcn/ui. No backend, no Supabase, no authentication — use hard-coded mock data only. Product name: "Crewledger". Audience: captains and crew of charter superyachts. Style: clean, calm, nautical — navy (#0B1F3A), white, sand (#F4EFE6), one accent teal (#0F9D8A). Inter font. Mobile first.

Page 1, "/" (landing):
- Hero: headline "Charter accounts done before the last night." Subtext: "Crew snap every receipt as they pay. Crewledger converts the currency, the captain approves, and your APA balance is always live." Buttons: "Start free" and "See how it works".
- Problem section: 3 cards — "Paper receipts get lost", "Reconciling takes hours on the last night", "Currency conversions by hand".
- How it works: 3 numbered steps — "Snap the receipt", "Captain approves", "Export the report".
- Feature grid: receipt photos, multi-currency, APA budget tracking, approvals, CSV reports, works on any phone.
- Final call to action and a simple footer.

Page 2, "/app/expenses/new" (log an expense, phone-sized):
- Top bar with back arrow and title "Log expense".
- Large "Take photo of receipt" area showing a preview after selection.
- Fields: Amount (big numeric input) with a currency select (EUR, USD, GBP, CHF) beside it; Date (default today); Category select (Food & provisions, Beverages, Fuel, Port & marina fees, Activities, Maintenance & parts, Crew, Other); Charter select (default "Smith family · Jan 10–17", plus "No charter (running cost)"); Merchant; Note.
- Below the amount, a small line: "≈ €1,742.10 at today's rate" (mock).
- Sticky bottom button "Save expense".

---

## Prompt 2 — Dashboard + expense list (Dec 29)

Add to the same app, using the same style and mock data:

Page "/app" (dashboard):
- Header with vessel name "M/Y Aurora" and user avatar.
- Active charter card: "Smith family · Jan 10–17", with Budget €40,000, Approved €31,850, Pending €1,200, Remaining €6,950, and a progress bar (approved = teal, pending = sand).
- "Log expense" primary button.
- "My recent expenses" list: merchant, category icon, date, original amount + currency, base amount in EUR, status badge (Pending / Approved / Rejected).
- Bottom navigation on mobile: Home, Expenses, Approvals, Charters, Reports.

Page "/app/expenses":
- Filters: month picker, status (All / Pending / Approved / Rejected), charter select.
- Table on desktop, cards on mobile; 12 mock expenses in EUR, GBP and USD. Clicking a row opens "/app/expenses/:id" with a large receipt image placeholder, all fields and the status history.

---

## Prompt 3 — Approvals + charter report (Dec 29)

Add, same style:

Page "/app/approvals" (captain):
- List of pending expenses as cards: receipt thumbnail (tap to enlarge), crew member name and department, merchant, category, amount + currency, converted EUR amount, date, charter.
- Each card has "Approve" (teal) and "Reject" (outline) buttons. Reject opens a dialog requiring a reason.
- Empty state: "All caught up. No expenses waiting."

Page "/app/charters/:id":
- Header: charter name, dates, status badge.
- Four stat tiles: Budget, Approved, Pending, Remaining (remaining in red if negative).
- Spend by category as a simple horizontal bar list.
- Expense table with all fields and a status column.
- "Export CSV" button (top right).

Page "/app/reports":
- Month picker, totals by category and by crew member, "Export CSV" button.
