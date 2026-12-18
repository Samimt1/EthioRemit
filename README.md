# EthioRemit

An educational international money-transfer simulation built with Next.js, React, TypeScript, Prisma and PostgreSQL (Neon).

> **Important:** EthioRemit is a learning/portfolio project, not a licensed remittance service. It does not collect, hold, or transfer real money. Do not enter real financial or identity information.

## Features

- Customer registration and login backed by PostgreSQL.
- Passwords hashed with bcrypt (12 rounds).
- Signed seven-day sessions stored in HTTP-only cookies.
- Middleware-protected customer dashboard and send-transfer routes.
- Role-based access for SUPER_ADMIN, ADMIN, MANAGER, CUSTOMER_SUPPORT, and CUSTOMER.
- Manager assignment during registration and manager-scoped transfer review.
- Persistent USD customer wallets with an auditable transaction history and administrator credits.
- Database-backed transfer requests, atomic balance reservations, approvals, rejections, and notifications.
- Admin user/staff management, reports, exchange-rate management, audit activity, and wallet credits.
- Responsive Next.js interface and illustrative USD/ETB calculator.

## Stack

- Next.js 15 App Router, React 19, TypeScript
- Prisma ORM 6 + PostgreSQL (Neon)
- bcryptjs password hashing + jose signed session tokens
- Custom CSS, Lucide React, Vercel

## Setup

Requirements: Node.js 22 LTS and npm.

```bash
git clone https://github.com/Samimt1/EthioRemit.git
cd EthioRemit
npm install
```

Create `.env` with `DATABASE_URL` and `DIRECT_URL` (Neon PostgreSQL), `AUTH_SECRET` (random secret at least 32 characters), `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` (at least 12 characters). Optionally set `DEFAULT_MANAGER_ID` and `TRANSFER_FEE_USD`.

```bash
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open http://localhost:3000. Set the USD/ETB rate in Admin → Exchange Rates before customers submit transfers.

## Routes

| Route | Purpose | Access |
|---|---|---|
| `/` | Home | Public |
| `/login` | Customer/admin sign in | Public |
| `/register` | Customer registration | Public |
| `/dashboard` | Customer dashboard | Authenticated customer |
| `/dashboard/send` | Submit a database-backed transfer request | Authenticated customer |
| `/dashboard/track` | Track a transfer and respond to information requests | Authenticated customer |
| `/dashboard/transfers` | Customer transfer history | Authenticated customer |
| `/dashboard/wallet` | Wallet balance and transaction history | Authenticated customer |
| `/dashboard/profile` | Customer profile | Authenticated customer |
| `/dashboard/settings` | Customer account settings | Authenticated customer |
| `/dashboard/support` | Customer help and support | Authenticated customer |
| `/admin` | Database-backed overview and recent activity | Staff |
| `/admin/users` | Search, inspect, and manage customers | Staff |
| `/admin/admins` | Create and manage administrator accounts | SUPER_ADMIN |
| `/admin/add-money` | Credit customer wallets with ledger and audit records | SUPER_ADMIN, ADMIN |
| `/admin/transfers` | Review assigned transfer requests | SUPER_ADMIN, assigned ADMIN/MANAGER |
| `/admin/wallets` | Wallet management | SUPER_ADMIN, ADMIN |
| `/admin/transactions` | Search wallet ledger entries | SUPER_ADMIN, ADMIN, CUSTOMER_SUPPORT |
| `/admin/exchange-rates` | Configure the USD/ETB rate for new requests | SUPER_ADMIN, ADMIN |
| `/admin/reports` | Database-backed reports and activity | SUPER_ADMIN, ADMIN |
| `/send`, `/track`, `/profile`, `/transfers` | Legacy customer route redirects | Authenticated customer |

## Authentication API

- `POST /api/auth/register` — create a CUSTOMER account.
- `POST /api/auth/login` — verify credentials and issue session cookie.
- `POST /api/auth/logout` — clear the session cookie.
- `GET /api/auth/me` — return the current session user.
- `GET /api/wallet` — return the authenticated customer's wallet summary.
- `GET /api/transfers` and `POST /api/transfers` — list or submit the authenticated customer's transfer requests.
- `PATCH /api/transfers/{transferId}` — send requested additional information for an owned transfer.
- `GET /api/admin/transfers` and `POST /api/admin/transfers/{transferId}` — review and decide assigned requests.
- `GET /api/admin/wallets?search=...` — search customer accounts.
- `POST /api/admin/wallets` — issue an idempotent wallet credit.
- `GET/POST /api/admin/exchange-rates` — read/update the configured USD/ETB rate.

## Vercel deployment

Add `DATABASE_URL` and `AUTH_SECRET` to the Vercel project environment variables. Apply the migration and seed the first admin against the production database from a trusted local terminal. Then redeploy. See [AUTHENTICATION.md](./AUTHENTICATION.md).

Never commit `.env` or paste secrets into source control.

## Current limitations

Transfer submission, balance reservation, approval/rejection decisions, notifications, and wallet ledger entries are persisted in PostgreSQL and use server-side authorization. An approved transfer is **not** a completed or paid transfer: funds remain reserved until an external payment confirmation workflow is integrated. The application does not currently initiate payouts or provide live exchange rates, and is not suitable for real remittance operations.

A real financial service additionally requires licensed payment partners, live rate sourcing, security testing, fraud/AML controls, regulatory authorization, and a verified payout/settlement workflow.

## Author

**Samuel Esubalew** — Software Engineering / Full Stack Development

- [GitHub](https://github.com/Samimt1)
- [Portfolio](https://my-portfolia-woad.vercel.app/)

No open-source license has been added. Contact the repository owner for reuse permissions.
