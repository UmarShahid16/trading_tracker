# Ledger Trading Journal

A personal trading journal built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and PostgreSQL. Trading records are private to the authenticated user. Money is persisted as PostgreSQL `DECIMAL(19,4)` and calculations use `decimal.js`.

## Requirements

- Node.js 20.9 or later
- npm
- PostgreSQL 15+ (or Docker Desktop for the included Compose service)

## Local setup (PowerShell)

1. Copy the template with `Copy-Item .env.example .env`, then replace `AUTH_SECRET` with a random value of at least 32 characters. In PowerShell, one option is `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
2. Start PostgreSQL with `docker compose up -d postgres`, or point `DATABASE_URL` at an existing PostgreSQL database.
3. Install packages with `npm.cmd install`.
4. Generate the client and apply the migration with `npm.cmd run db:generate` and `npm.cmd run db:migrate`.
5. Add local sample records with `npm.cmd run db:seed`.
6. Start the app with `npm.cmd run dev`, then open `http://localhost:3000`.

The seeded account is `demo@tradingjournal.local`; its password is the value of `DEMO_PASSWORD` (defaults to `LocalDemo-2026!`). You can also enable `DEV_AUTH_BYPASS=true` in `.env` to open the seeded local account without signing in. The bypass is ignored in production. Never use the seeded credentials or bypass in a deployed environment.

## Database commands

- `npm.cmd run db:generate` regenerates Prisma Client.
- `npm.cmd run db:migrate` creates/applies development migrations.
- `npm.cmd run db:deploy` applies checked-in migrations in deployment environments.
- `npm.cmd run db:seed` upserts the sample user and five recent trading days.
- `npm.cmd run db:studio` opens Prisma Studio.

## Verification

- `npm.cmd run typecheck`
- `npm.cmd run lint`
- `npm.cmd test`
- `npm.cmd run build`

The calculation tests cover positive, below-target, break-even, loss, dated cash adjustments, and downstream balance recalculation. The database enforces one trading day per user/date with a unique constraint. Full CRUD/migration verification requires a reachable PostgreSQL instance.

## Authentication and data model

Registration hashes passwords with bcrypt. Sessions are signed JWTs in HTTP-only, same-site cookies; production requires a strong `AUTH_SECRET` and HTTPS. API handlers resolve the session user before querying or mutating data. Models are in `prisma/schema.prisma`, and the initial PostgreSQL migration is checked in under `prisma/migrations`.

`TradingDay.dailyTarget` stores the target applicable at creation time, so later settings changes do not rewrite historical achievement. Deposits and withdrawals are separate signed `BalanceAdjustment` records; they do not contribute to net P/L. A dated adjustment is treated as occurring after that date's trading close and is applied once to the next trading session's suggested opening balance. Balance history includes those cash movements. The trading service recalculates later suggested opening balances transactionally when a historical record or balance adjustment changes.

## Notes

- The application has no multi-tenant organization layer; the user relation and all API ownership filters are ready for individual multi-user accounts.
- The sample seed uses dates from December 2026 to provide varied chart states. It is safe to rerun locally.
- In this environment `npm` may be blocked by PowerShell execution policy; use `npm.cmd` as shown above.
