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

### After the MVP (branch `offline`, M8 to M11 in §12)
- Expenses without a receipt, with a reason
- Offline mode: logging, then handing over to the captain by QR code; the plan is in §14

### Not now (do NOT build; add ideas to the bottom of this file)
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
| Hosting | Vercel Hobby, functions in Frankfurt (`vercel.json`), next to the database |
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
  receiptUrl      text                     -- NULL = no receipt; then noReceiptReason is required
  noReceiptReason text                     -- set only when there is no receipt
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
- An expense has either a receipt photo or a reason for having none, never both. The captain sees "No receipt" and the
  reason before deciding.
- Rejecting requires a reason. Approved expenses are locked (no edit, no delete).
- The captain can undo an approval or a rejection, from the expense's own page. The expense is pending again, its creator
  is notified and can correct or delete it, and it needs a new decision. Not while its charter is closed: reopen the charter first.
- Notifications are read from the expenses, not stored: for the captain, expenses logged by others (unread while
  pending); for crew, their own expenses once reviewed, or when the captain undoes a decision. Closing the bell's list marks them all read, and
  seeing the expense itself (Approvals, Expenses or its own page) marks that one read. The open app checks
  every 2 seconds, or every 30 after 5 minutes without a touch (each check costs about 80 ms of CPU, and Vercel Hobby
  includes 4 CPU hours a month: roughly 100 hours of active use, all users together); news pops up with a short sound.
- Without internet, on a phone where the app was opened and logged in online before:
  - `public/sw.js` shows the static page `/offline`: the last downloaded totals of the current charter, the form, and
    "Waiting to send". The service worker keeps nothing else and runs in production builds only.
  - A new expense that cannot reach the server is saved on the phone (IndexedDB) with its photo. The open app sends it
    when the server can be reached again; on iPhone nothing is sent while the app is closed.
  - The phone chooses the expense's id, so sending it again never makes a second one.
  - If the server refuses it (e.g. the charter closed), it stays on the phone with the reason, to be corrected or deleted.
  - Foreign amounts are estimates from the last downloaded rates; the server sets the `spentOn` rate.
  - Logging out removes the downloaded data. Unsent expenses stay, and are sent when the same person logs in again.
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
- `/offline` shown by the service worker when there is no internet (§8)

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

CSV columns: `date, crew_member, department, category, merchant, note, amount, currency, fx_rate, amount_base, base_currency, status, charter, receipt_url, no_receipt_reason`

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
| M8 | No receipt: a reason instead of the photo | Captain sees "No receipt" and the reason in Approvals; the CSV shows it |
| M9 | Offline logging (§14, step 1) | An expense logged with the internet off is sent once, with its photo, when it is back |
| M10 | Phone-to-phone test page (§14, step 2) | We know which phones and networks can send a photo directly |
| M11 | Send to captain (§14, step 3) | The captain scans a crew member's code offline and sees the expenses and new totals |

## 13. Seed data (`pnpm db:seed`)

- Vessel "M/Y Aurora", base EUR
- Captain: captain@demo.yacht / `Demo1234!`; crew: chef@demo.yacht, chiefstew@demo.yacht, engineer@demo.yacht (same password)
- Charter "Smith family", 7 days, APA €40,000, ~15 expenses across categories, EUR/GBP/USD, mixed statuses
- 5 running-cost expenses with no charter

## 14. Ideas parking lot (add here, don't build)

- Crew change their own password (today they keep the captain's temporary one)
- Limit repeated login attempts
- Phone notifications while the app is closed (web push; needs the `web-push` package)
- Offline mode (being built as M9 to M11), in this order. No phone app needed; ask crews first how often they are really offline.
  1. **Offline logging.** Built in M9; the rules are in §8.
  2. **Phone-to-phone test.** A small test page sends one photo between two phones with the internet off (WebRTC, paired
     by QR code). Try iPhone and Android in both directions, on a phone hotspot without mobile signal and on the
     yacht's Wi-Fi (guest networks may keep devices apart). Also try whether one scan is enough. Step 3 sends photos
     only if this works.
  3. **Send to captain.** Both phones are on the same Wi-Fi or hotspot; no internet needed.
     - Crew: one "Send to captain" button on Expenses, for everything unsent, shown only when there is something to
       send. It shows a QR code with the expense details (several codes if there are many).
     - Captain: one "Scan crew" button on Approvals, which opens the camera in the app. After the scan the details are
       there and the totals are updated.
     - The captain's phone then shows a QR code for the crew member to scan. That connects the phones, and the photos
       are sent with progress ("3 of 5 photos").
     - If the connection fails, the captain still has the details; crew show the photos on their own phone.
     - The captain approves or rejects as usual. Decisions wait on the captain's phone until the expense reaches the
       server, and are refused if the amount changed since. The server never trusts a scanned expense as saved.
  - To solve: unsent data is lost with the phone; iPhones may delete it if the app is not on the home screen; a charter
    closed before its last expenses arrive; someone logged out or removed with unsent expenses.
