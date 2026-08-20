# KOLONY — Fractional Real Estate on Stellar

A platform for **verified investors to fractionally own real estate**. Discover offerings,
evaluate financials, invest with testnet USDC, hold tokenized units, claim distributions,
and participate in governance — all on a compliance-first, audited foundation.

This is the **MVP closed-loop slice** of Project D (see `BLUEPRINT_PROJECT_D_FRACTIONAL_REAL_ESTATE (1).md`):

> Sponsor creates offering → admin approves → verified investor connects wallet → investor
> buys testnet units with testnet USDC → portfolio updates → sponsor funds a simulated
> distribution → investor claims it → governance proposal is voted and timelocked

## Tech stack

- **Next.js 16 (App Router) + TypeScript + Tailwind CSS 4** — web app
- **Prisma 6** — SQLite for local dev, PostgreSQL-ready via `DATABASE_URL`
- **Mock chain layer** — a DB-backed Stellar/Soroban simulator behind a swappable
  `ChainProvider` interface (`src/lib/chain/provider.ts`). Swap the implementation for real
  Stellar/Soroban when ready; the server actions only depend on the interface.
- **HMAC-signed session cookies** — auth via `src/lib/auth.ts` (bcrypt password hashing,
  role guards, server-enforced RBAC)
- **Zod** — input validation on every server action

## Getting started

```bash
npm install
npx prisma db push        # create the SQLite DB
npx prisma db seed        # seed demo users, platform accounts, 2 sample properties
npm run dev               # http://localhost:3000
```

For a production build (recommended — state-returning server actions are flaky under the
dev Turbopack server):

```bash
npm run build
npm run start
```

## Demo accounts (seeded)

| Role     | Email                 | Password      |
| -------- | --------------------- | ------------- |
| Investor | investor@kolony.dev   | password123   |
| Sponsor  | sponsor@kolony.dev    | password123   |
| Admin    | admin@kolony.dev      | password123   |

The seeded investor has a pre-verified KYC status and a funded USDC wallet. New
registrations can run mock KYC from `/app/verification`.

## Areas

- **Public** — landing, marketplace (`/properties`), property detail, how-it-works, learn
- **Investor** (`/app`) — overview, property offering rooms (quote → invest), portfolio,
  distributions (claim), governance (vote), verification
- **Sponsor** (`/console`) — create offerings, property overview, create & fund
  distribution periods, propose governance actions
- **Admin** (`/admin`) — offering review queue (approve & open), audit trail

## Testing

```bash
npx tsx scripts/smoke.ts            # closed loop through the mock chain layer
node scripts/e2e-browser.mjs        # full UI E2E (Playwright; server must be on :3100)
```

The browser E2E resets the DB, then walks the entire closed loop in the real UI:
invest → distribution fund → claim → governance propose/vote/finalize/execute →
new offering → admin approve → new investor registers & KYC's.

## Architecture notes

- **All money is integer "stroops"** (Stellar's 7-decimal precision) — see `src/lib/money.ts`.
  No floats anywhere in financial math.
- **Compliance before transfer** — the mock `Offering` contract rejects subscriptions from
  unverified users and non-whitelisted accounts; every state change is mirrored on-chain
  and written to the audit log.
- **Contract state lives in the chain layer** (`ContractState` rows) — the DB is the ledger;
  property rows mirror on-chain status for querying.
- **Real Soroban swap-in** — implement `src/lib/chain/provider.ts` against
  `@stellar/stellar-sdk` + `soroban-client`, and point `src/lib/chain/index.ts` at it.
