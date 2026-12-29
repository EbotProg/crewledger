# Lovable → Next.js conversion log

Fill this in as you go. It becomes your reusable checklist and the "how I did it" part of your case study.

## Source
- Lovable project: https://lovable.dev/projects/09300e34-449a-5a1a-9dd1-1b8ae5bd0634
- Framework Lovable generated (React + Vite / TanStack Start / other): TanStack Start (React 19, Vite 8, Tailwind v4)
- Exported to: `/lovable-export` on (date): 2026-12-28 (git-ignored, reference only)

## Checklist
- [x] Export from Lovable to GitHub, copy into `/lovable-export`
- [x] Copy the theme (colors, fonts) into the Next.js config — landing and app palettes done. Tailwind v4 has no `tailwind.config`: the theme is in `src/styles.css` → `src/app/globals.css`
- [ ] Copy `src/components/ui/*` (shadcn) — skip any the Next.js app already has (landing page needs only `button`, already there)
- [ ] Copy app components into `src/components` — landing page done
- [ ] Map each route to an `app/` folder (table below) — landing page done
- [ ] Replace router `Link`/`useNavigate` with `next/link` / `useRouter` from `next/navigation` — landing page done
- [ ] Add `"use client"` to components using state, effects or event handlers — landing page needs none
- [ ] Replace `<img>` with `next/image` where it matters (landing page) — nothing to do: the page has no images, only markup and inline SVG
- [ ] Replace mock data with real data (server components / server actions) — landing page keeps its sample figures, they are illustrations
- [ ] Add `metadata` per page, `sitemap.ts`, `robots.ts`, Open Graph image — landing `metadata` done; the rest is M7
- [x] `pnpm build` passes (landing page, 2026-12-28)

## Route map
| Lovable route | Next.js path | Server or client | Notes |
|---|---|---|---|
| `/` | `src/app/(marketing)/page.tsx` | server (static) | Done 2026-12-28 |
| `/app` | `src/app/app/page.tsx` | server | |
| `/app/expenses/new` | `src/app/app/expenses/new/page.tsx` | server page, client form | Done 2026-12-28 |
| | | | |

## Step log

### Landing page (2026-12-28)
1. Excluded `lovable-export` in `tsconfig.json` and `eslint.config.mjs`, so its files are not type-checked, linted or built.
2. Copied `src/components/Logo.tsx` → `src/components/logo.tsx`, unchanged.
3. Moved the illustrations (`HeroMock`, the three phone screens, `SpendChart`) from `src/routes/index.tsx` → `src/components/landing/mocks.tsx`, markup unchanged.
4. Copied the figures they use from `src/lib/mock-data.ts` → `src/lib/landing-sample.ts`. Form options and the unused `budget` value were left out.
5. Copied the page body and its text → `src/app/(marketing)/page.tsx`. It stays a Server Component and is prerendered as static HTML.
6. Copied the `.theme-landing` palette into `src/app/globals.css`, with the tokens it depends on (`teal`, `deep-teal`, `gold`, `tint`, `ink`, `radius`). All values sit inside `.theme-landing`, so other pages keep their look.
7. Replaced router `Link to` with `next/link` `href`. The mock targets became real ones: "Log in" → `/login`, "Start free" (×3) → `/signup`. Links to sections of the same page stay plain `<a href="#…">`.
8. Replaced the route's `head()` with a `metadata` export: same title, description, Open Graph and Twitter values, plus canonical URL, `og:url` and site name.
9. Added classes to the landing buttons to restore the exported size, gap, shadow and hover (see problems below).
10. Did not copy: Google Fonts `<link>` (Inter already loads through `next/font`), React Query provider, toaster, Lovable error reporting, favicon.
11. Checked: typecheck, lint and build pass. Compared all 225 elements with the original in a browser at 390 px and 1280 px: same positions and sizes, no console errors, links work.

### Login, signup and vessel setup (2026-12-28)
1. Not Lovable screens: they were built directly in the app. Wrapped them in `.theme-landing` so they match the landing page.
2. Used the Lovable logo above the login and signup forms.
3. Added `.theme-landing` to the currency dropdown as well, because it renders outside the page wrapper.

### Log expense form (2026-12-28)
1. Copied the `:root` palette (navy, sand, teal) into `src/app/globals.css`. It is now the default for `/app`; `.theme-landing` still overrides it on the public pages.
2. Split `src/routes/app.expenses.new.tsx`: a server page loads charters and currencies, and `src/components/expense-form.tsx` (`"use client"`) holds the form. Markup and classes kept.
3. Put the signed-in header in a route group, `src/app/app/(shell)`, so this page can stay full screen as designed.
4. Replaced `useState` fields with React Hook Form + zod, and added error messages.
5. Replaced mock charters, currencies and categories with real data, and the mock "≈ €1,742.10" line with a live rate (`src/components/conversion-line.tsx`).
6. Replaced the "Demo only" toast with a real save: photo to Vercel Blob, then a Server Action, then the expense's page. The upload starts as soon as the photo is chosen, so saving is quick.

### Going live (M7)
1. Added `sitemap.ts`, `robots.ts`, an Open Graph image and Lovable's icon as `src/app/icon.svg`.
2. Changed landing copy that did not match the product: "query" is now "reject", receipts are "linked" instead of "attached", and the "Pricing" menu item is gone because there is no pricing.

### Dashboard, expense list and expense page (2026-12-29)
1. Ported the three screens into `src/app/app/(shell)/page.tsx`, `expenses/page.tsx` and `expenses/[id]/page.tsx`; mock data replaced with real queries, react-router links with `next/link`.
2. Split the shared pieces into components: menu with the active item marked (`app-nav.tsx`), account menu, active charter card, filters, expense table (cards on phones), category icons and back link.
3. Filters live in the URL, so a filtered list can be reloaded and shared.
4. Added the shadcn components the screens use: alert dialog, avatar, dropdown menu and table.

### Added after the port, not from Lovable (2026-12-29)
1. Number of expenses waiting for approval in the captain's menu. A layout is not rendered again on navigation, so `pending-count.tsx` asks `/api/approvals/count` on page change, on returning to the tab and every 30 seconds.
2. Loading bar at the top of the page (`nextjs-toploader`).
3. Crew page: the form moved into a dialog opened from the top; each person can be edited or removed.
4. New charter form moved into a dialog on the charters page; `/app/charters/new` is gone.

## Problems hit and fixes
| Step | Problem | Fix | Time lost |
|---|---|---|---|
| Theme | Lovable's `:root` colors would have restyled the `/app`, login and signup pages | Ported only the `.theme-landing` scope | |
| Buttons | The app's shadcn Button is a newer, smaller style (32 px instead of 36 px, no shadow, transparent border) | Size, gap, shadow, hover and `border-0` set on the landing buttons; shared Button unchanged | |
| Metadata | Canonical and `og:url` came out as `/`: Next.js does not fall back to the Vercel URL for them | `metadataBase` reads `NEXT_PUBLIC_APP_URL`; it must be set in Vercel (checked with `https://yacht.ebotprog.ink`) | |
| Expense form | The design says "or choose one from your phone", but `capture` on the file input opens only the camera | Split into two inputs: the large area opens the camera, the text link opens the photo library | |
| Expense form | Vercel limits request bodies to 4.5 MB; receipts may be 8 MB | The browser uploads straight to Vercel Blob with a short-lived token, after shrinking large photos | |
| Expense form | shadcn's Select ignores a plain `h-16` | Used `data-[size=default]:h-16` | |
| Dev server | Pages opened with old styles until Ctrl+F5, even with `.next` deleted | Not this app: another project's service worker, installed in the browser for `localhost:3000`, kept serving its stored copy of `/_next/static`. Clear the site data for `localhost:3000`, and run that project on another port | |
| Theme | The two apps calculate corner sizes differently | Left as is: corners differ by under 3 px inside the small mock-ups | |

## Time per step
| Step | Minutes |
|---|---|
| Export + copy | |
| Routing | |
| Client/server split | |
| Data wiring | |
| SEO | |

## Before/after test (landing page)
| Test | Before (Lovable export) | After (Next.js) |
|---|---|---|
| `curl -s URL \| grep -c "<h1"` | 1 (local dev server) | 1 (local production build) |
| `curl -s -A "GPTBot" URL` shows page text? | Yes: TanStack Start also renders on the server (checked with a default user agent) | Yes |
| PageSpeed mobile: SEO / LCP | | |
| WhatsApp link preview (title, image) | | |
