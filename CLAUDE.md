# Instructions for the AI coding assistant

Read `SPEC.md` fully before writing any code. It is the source of truth for scope, data model, rules and routes.

## How we work
- Build **one milestone at a time** from SPEC.md §12 (M1 → M7). Before starting, state which milestone and list the files you will create or change. Stop when its "Done when" is met and tell me how to verify it.
- Never build anything from "Not now". If you think something is missing, add it to SPEC.md §14 instead of building it.
- Ask before adding any dependency not listed in SPEC.md §6.
- After each milestone run: `pnpm typecheck && pnpm lint && pnpm build`. Fix every error before saying it is done.
- Keep changes small and readable. No placeholder code, no TODOs left in finished milestones.

## Code conventions
- TypeScript strict. No `any`.
- App Router. Server Components by default; add `"use client"` only for interactive components.
- Mutations through **Server Actions**, each validated with **zod**, each starting with an auth + membership check (`requireMember()` / `requireCaptain()` helpers in `src/lib/auth-guards.ts`).
- Every DB query filters by the member's `vesselId`. Never trust a vesselId, userId or role from the client.
- Money: integers in minor units only. Format with `Intl.NumberFormat`. Conversion helper in `src/lib/money.ts`; FX fetch in `src/lib/fx.ts`.
- DB: Drizzle schema in `src/db/schema.ts`, client in `src/db/index.ts`, migrations via drizzle-kit. Seed in `src/db/seed.ts`.
- UI: shadcn/ui components in `src/components/ui`; app components in `src/components`. Tailwind only, no CSS files beyond globals.
- Forms: React Hook Form + zod resolver (shadcn Form).
- Dates: `date-fns`.

## Folder layout
```
src/
  app/
    (marketing)/page.tsx        landing
    (auth)/login, signup
    onboarding/
    app/                        signed-in area (layout checks session)
    api/export/...
  components/
  db/
  lib/
```

## UI from Lovable
Screens designed in Lovable are exported to `/lovable-export` (not part of the build). When I ask, port a screen
into the Next.js app: keep its markup and Tailwind classes, replace mock data with real data, replace
react-router links with `next/link`, and record every step in `CONVERSION.md`.

## Scripts expected in package.json
`dev`, `build`, `start`, `lint`, `typecheck` (`tsc --noEmit`), `db:generate`, `db:migrate`, `db:seed`.
