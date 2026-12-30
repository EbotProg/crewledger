# SPEC — Yacht Crew Expense Tracker (MVP)

Working name: **Crewledger** (change freely).
Live target: `yacht.ebotprog.ink` on Vercel by **Thu Dec 31, 2026**.

## 1. Problem

On charter yachts, guests pay an **APA (Advance Provisioning Allowance)** up front to cover trip costs
(food, fuel, drinks, port fees, activities). Heads of department (HODs) spend it across many ports and
currencies and keep **paper receipts**. On the last night the captain reconciles everything by hand and
shows the guest where the money went. Month-end accounts for the management company are done the same way.

## 2. Solution (one sentence)

Crew log each expense with a receipt photo the moment they pay; the app converts it to the vessel's base
currency, the captain approves it, the charter's APA balance is always live, and reports export as CSV.

## 3. Users and roles

| Role | Can do |
|---|---|
| **Captain** | Everything: manage vessel, crew, charters; approve/reject expenses; export reports |
| **Crew** (an HOD or crew member) | Log expenses; see own expenses; see the active charter's balance |

One user belongs to one vessel in the MVP (table supports more later).

## 4. The demo flow (acceptance test — must work end to end)

1. Captain signs up, creates vessel "M/Y Aurora", base currency EUR.
2. Captain adds a crew member (email + temporary password; no email sending in MVP).
3. Captain creates charter "Smith family", Jan 10–17, APA budget €40,000.
4. Crew logs in on a phone, logs €620 "Food & provisions" with a receipt photo, charter = Smith.
5. Crew logs £1,500 "Beverages" → app converts to EUR at that date's rate and stores the rate.
6. Captain opens Approvals, sees both with photos, approves one, rejects the other with a reason.
7. Charter page shows Budget / Approved spent / Pending / Remaining, correctly.
8. Captain exports the charter report as CSV (all expenses, with base-currency amounts and receipt links).
9. Captain exports a month report (all expenses in a month, any charter or none) as CSV.

## 5. Scope

### In the MVP
- Email + password auth, sign up, log in, log out
- Onboarding: create vessel (name, base currency) → creator becomes captain
- Captain adds crew (name, email, temp password, department)
- Charters: create, list, view; fields below
- Expenses: create (with receipt photo), list, view; filter by month, status, charter
- Currency conversion at the expense date, rate stored on the expense
- Approvals: approve / reject with reason (captain only)
- Notifications inside the app: the captain hears about new expenses, crew about reviewed ones
- Charter page with APA summary
- CSV export: per charter, per month
- Public landing page (static, SEO metadata, sitemap, Open Graph image)
- Seed script with demo data

### Not now (do NOT build; add ideas to the bottom of this file)
- Offline mode / sync
- PDF export
- Email invites, password reset emails
- Multiple vessels per user, management-company accounts
- Receipt OCR
- Payments, cards, accounting integrations, VAT handling

## 6. Stack

| Part | Choice |
|---|---|
| Framework | Next.js (App Router), TypeScript, React Server Components, Server Actions |
| UI | Tailwind CSS + shadcn/ui (same kit Lovable uses), lucide-react icons |
| DB | Neon Postgres |
| ORM | Drizzle ORM + drizzle-kit migrations |
| Auth | Better Auth (email + password, Drizzle adapter) |
| Validation | zod |
| Files | Vercel Blob (receipt images) |
| FX rates | Frankfurter API (free, ECB rates, no key) — base URL in env `FX_API_BASE`; verify current URL at frankfurter.dev |
| Hosting | Vercel Hobby |
| Package manager | pnpm |

## 7. Data model

All money is stored as **integers in minor units** (cents). Never floats.

```
user          (managed by Better Auth: id, name, email, emailVerified, image, createdAt, updatedAt)

vessel
  id              uuid pk
  name            text not null
  baseCurrency    char(3) not null        -- ISO 4217, e.g. EUR, USD
  createdAt       timestamptz default now()

membership
  id              uuid pk
  userId          text fk -> user.id  (unique: one vessel per user in MVP)
  vesselId        uuid fk -> vessel.id
  role            enum('captain','crew') not null
  department      enum('bridge','interior','galley','deck','engineering') not null
  notificationsSeenAt timestamptz default now()   -- newer notifications are unread
  createdAt       timestamptz default now()

charter
  id              uuid pk
  vesselId        uuid fk -> vessel.id
  name            text not null            -- e.g. "Smith family"
  startDate       date not null
  endDate         date not null
  apaBudgetMinor  integer not null         -- in vessel base currency
  status          enum('active','closed') default 'active'
  createdAt       timestamptz default now()

charter_top_up                             -- extra APA paid in after the original budget
  id              uuid pk
  charterId       uuid fk -> charter.id (deleted with it)
  amountMinor     integer not null, > 0    -- in vessel base currency
  receivedOn      date not null
  note            text
  createdById     text fk -> user.id
  createdAt       timestamptz default now()

expense
  id              uuid pk
  vesselId        uuid fk -> vessel.id
  charterId       uuid fk -> charter.id  NULL = running cost, not a charter
  createdById     text fk -> user.id
  spentOn         date not null            -- date on the receipt
  amountMinor     integer not null         -- in original currency
  currency        char(3) not null
  fxRate          numeric(18,8) not null   -- 1 unit of currency = fxRate units of base currency
  amountBaseMinor integer not null         -- round(amountMinor * fxRate)
  category        enum(see below) not null
  merchant        text                     -- optional
  note            text
  receiptUrl      text not null
  status          enum('pending','approved','rejected') default 'pending'
  rejectionReason text
  reviewedById    text fk -> user.id
  reviewedAt      timestamptz
  notificationReadAt timestamptz           -- its latest notification was read by seeing the expense
  createdAt       timestamptz default now()
```

Categories: `food_provisions`, `beverages`, `fuel`, `port_marina`, `activities`,
`guest_supplies`, `laundry_cleaning`,
`maintenance_parts`, `crew`, `other` (labels: Food & provisions, Beverages, Fuel, Port & marina fees,
Activities, Guest supplies & decor, Laundry & cleaning, Maintenance & parts, Crew, Other).

Currencies offered in the form: EUR, USD, GBP, CHF, plus any 3-letter code the FX API supports.

## 8. Business rules

- **Every query is scoped by the signed-in user's vesselId.** A user must never read or write another vessel's data. Check membership in every server action and route handler.
- Only captains: manage crew, create/close charters, approve/reject, export.
- Crew can edit/delete their own expense only while it is `pending`.
- Removing a crew member deletes their login. Expenses they logged stay, with their name and department; adding the
  same email again restores them. The captain can't be edited or removed.
- Rejecting requires a reason. Approved expenses are locked (no edit, no delete).
- Notifications are read from the expenses, not stored: for the captain, expenses logged by others (unread while
  pending); for crew, their own expenses once reviewed. Closing the bell's list marks them all read, and
  seeing the expense itself (Approvals, Expenses or its own page) marks that one read. The open app checks
  every 30 seconds; news pops up with a short sound.
- FX: if `currency == baseCurrency`, `fxRate = 1`. Otherwise fetch the rate for `spentOn` (or the nearest earlier business day, which the API returns). If the API fails, show an error and do not save.
- Charter summary (all in base currency):
  - `approved` = sum of `amountBaseMinor` where status = approved
  - `pending` = sum where status = pending
  - `total` = `apaBudgetMinor` + sum of the charter's top-ups
  - `remaining` = `total - approved - pending`
- Top-ups: only the captain, only on an open charter, any number of them. A wrong one is deleted and added again;
  `apaBudgetMinor` only changes to correct a mistake. The CSV exports list expenses only.
  - Show remaining in red when negative.
- Receipt upload: images only (jpeg, png, webp, heic), max 8 MB.
- Dates are shown in the user's locale; stored as dates (no timezone) for `spentOn`.

## 9. Pages and routes

Public:
- `/` landing page (static): hero, problem, how it works (3 steps), features, CTA to sign up
- `/login`, `/signup`

App (signed in):
- `/onboarding` create vessel (only if the user has no membership)
- `/app` dashboard: active charter card (budget / spent / pending / remaining), my recent expenses, "Log expense" button
- `/app/expenses/new` mobile-first form: photo (camera on phone), amount, currency, date (default today), category, charter (default: active charter), merchant, note
- `/app/expenses` list with filters (month, status, charter); crew see own, captain sees all
- `/app/expenses/[id]` detail with receipt image, status, review info
- `/app/expenses/[id]/edit` same form as new; own expense, only while pending
- `/app/approvals` captain: pending expenses (newest first), receipt thumbnail, approve / reject (reason dialog)
- `/app/charters` list, new charter in a dialog; `/app/charters/[id]` summary + expense table + "Export CSV"; the captain edits an open charter in a dialog
- `/app/reports` month picker + "Export CSV"
- `/app/crew` captain: list crew, add, edit and remove crew

API (route handlers, for file downloads):
- `GET /api/export/charter/[id]` → CSV
- `GET /api/export/month?m=YYYY-MM` → CSV

CSV columns: `date, crew_member, department, category, merchant, note, amount, currency, fx_rate, amount_base, base_currency, status, charter, receipt_url`

## 10. Non-functional

- Mobile first: expense form must be usable one-handed on a phone.
- Logging an expense: under 20 seconds for a practiced user.
- Lighthouse on landing page: SEO ≥ 90.
- Landing page: `generateMetadata`/`metadata`, `sitemap.ts`, `robots.ts`, Open Graph image.
- No secrets in the repo; `.env.example` lists every variable.

## 11. Environment variables

```
DATABASE_URL=            # Neon connection string
BETTER_AUTH_SECRET=      # openssl rand -base64 32
BETTER_AUTH_URL=         # http://localhost:3000 locally, https://yacht.ebotprog.ink in prod
BLOB_READ_WRITE_TOKEN=   # from Vercel Blob
FX_API_BASE=             # Frankfurter base URL (verify at frankfurter.dev)
NEXT_PUBLIC_APP_URL=
```

## 12. Build milestones (do in order, one at a time)

| # | Milestone | Done when |
|---|---|---|
| M1 | Scaffold: Next.js, Tailwind, shadcn/ui, Drizzle, Neon connected, schema + first migration | `pnpm dev` runs, tables exist in Neon |
| M2 | Auth + onboarding: signup, login, logout, create vessel, membership | New user lands on /app with a vessel |
| M3 | Expenses: form with Blob upload + FX conversion, list, detail | Demo flow steps 4–5 work |
| M4 | Charters: create, list, summary math | Demo flow steps 3 and 7 work |
| M5 | Approvals + crew management | Demo flow steps 2 and 6 work |
| M6 | CSV exports | Demo flow steps 8–9 work |
| M7 | Landing page + SEO + seed script + deploy to Vercel | Live URL, whole demo flow works in production |

## 13. Seed data (`pnpm db:seed`)

- Vessel "M/Y Aurora", base EUR
- Captain: captain@demo.yacht / `Demo1234!`; crew: chef@demo.yacht, chiefstew@demo.yacht, engineer@demo.yacht (same password)
- Charter "Smith family", 7 days, APA €40,000, ~15 expenses across categories, EUR/GBP/USD, mixed statuses
- 5 running-cost expenses with no charter

## 14. Ideas parking lot (add here, don't build)

- Crew change their own password (today they keep the captain's temporary one)
- Limit repeated login attempts
- Phone notifications while the app is closed (web push; needs the `web-push` package)
