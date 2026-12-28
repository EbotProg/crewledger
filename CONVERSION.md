# Lovable → Next.js conversion log

Fill this in as you go. It becomes your reusable checklist and the "how I did it" part of your case study.

## Source
- Lovable project:
- Framework Lovable generated (React + Vite / TanStack Start / other):
- Exported to: `/lovable-export` on (date):

## Checklist
- [ ] Export from Lovable to GitHub, copy into `/lovable-export`
- [ ] Copy `tailwind.config` theme (colors, fonts) into the Next.js config
- [ ] Copy `src/components/ui/*` (shadcn) — skip any the Next.js app already has
- [ ] Copy app components into `src/components`
- [ ] Map each route to an `app/` folder (table below)
- [ ] Replace router `Link`/`useNavigate` with `next/link` / `useRouter` from `next/navigation`
- [ ] Add `"use client"` to components using state, effects or event handlers
- [ ] Replace `<img>` with `next/image` where it matters (landing page)
- [ ] Replace mock data with real data (server components / server actions)
- [ ] Add `metadata` per page, `sitemap.ts`, `robots.ts`, Open Graph image
- [ ] `pnpm build` passes

## Route map
| Lovable route | Next.js path | Server or client | Notes |
|---|---|---|---|
| `/` | `src/app/(marketing)/page.tsx` | server | |
| `/app` | `src/app/app/page.tsx` | server | |
| `/app/expenses/new` | `src/app/app/expenses/new/page.tsx` | client form | |
| | | | |

## Problems hit and fixes
| Step | Problem | Fix | Time lost |
|---|---|---|---|
| | | | |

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
| `curl -s URL \| grep -c "<h1"` | | |
| `curl -s -A "GPTBot" URL` shows page text? | | |
| PageSpeed mobile: SEO / LCP | | |
| WhatsApp link preview (title, image) | | |
