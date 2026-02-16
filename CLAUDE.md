# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start development server at http://localhost:3000
npm run build    # Production build
npm run lint     # Run ESLint
npm test         # Run Vitest in watch mode
npm run test:run # Run Vitest once (CI)

npx prisma migrate dev   # Run pending migrations and regenerate client
npx prisma studio        # Open Prisma Studio (DB GUI)
npx prisma generate      # Regenerate Prisma client after schema changes (required before running tests in a fresh clone)
```

## Architecture

This is a **Lifting Diary** workout tracking app. Authenticated users log workouts, view stats (this week/month, total volume, streak), and browse workout history.

**Stack:** Next.js 16 App Router + React 19 + Clerk v6 (auth) + Prisma 7 on SQLite + Tailwind CSS v4

### Key Conventions

- All data operations use **Next.js Server Actions** (no API routes) — see `app/dashboard/actions.ts`
- All server actions call `await auth()` first and throw/return early if no `userId`
- Dashboard page (`app/dashboard/page.tsx`) redirects to `/sign-in` if unauthenticated via `auth()` from Clerk
- **No `User` model in the DB** — Clerk's `userId` string is stored directly on the `Workout` model

### Data Model

Three-level hierarchy with cascading deletes: `Workout → Exercise → Set`

```
Workout   { id, userId (Clerk), name, createdAt }
Exercise  { id, workoutId, name, order }
Set       { id, exerciseId, reps, weight (Float), order }
```

### Auth

Clerk middleware lives in `proxy.ts` (root level) — note this is unconventionally named instead of `middleware.ts`. It runs `clerkMiddleware()` with default config; route protection is enforced manually in each page/action.

Sign-in/sign-up pages use Clerk's catch-all slug pattern (`[[...sign-in]]`, `[[...sign-up]]`) and redirect to `/dashboard` on success.

### Prisma Setup

- Generated client output: `app/generated/prisma` (non-standard location, set in `prisma/schema.prisma`)
- Config file: `prisma.config.ts` (Prisma 6+ top-level config) — sets schema path, migrations path, and datasource URL from `DATABASE_URL` env var
- Local DB file: `dev.db` (SQLite, gitignored)

### Environment Variables

Required in `.env.local`:
```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=
DATABASE_URL=                         # e.g. file:./dev.db
```

### Testing

- **Vitest** with `@testing-library/react` and jsdom
- Test files co-located next to source: `*.test.ts` (server/node) and `*.test.tsx` (components/jsdom)
- Mocking pattern: `vi.mock("@clerk/nextjs/server", ...)`, `vi.mock("@/lib/db", ...)`, `vi.mock("next/cache", ...)`
- `vitest.config.ts` includes a resolve alias for `@/app/generated/prisma` pointing to the generated client

### Path Aliases

`@/*` maps to the project root (e.g. `@/lib/db`, `@/app/generated/prisma`).
