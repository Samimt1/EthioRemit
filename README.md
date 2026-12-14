# EthioRemit

An educational international money-transfer simulation built with Next.js, React, TypeScript, Prisma and PostgreSQL (Neon).

> **Important:** EthioRemit is a learning/portfolio project, not a licensed remittance service. It does not collect, hold, or transfer real money. Do not enter real financial or identity information.

## Features

- Customer registration and login backed by PostgreSQL.
- Passwords hashed with bcrypt (12 rounds).
- Signed seven-day sessions stored in HTTP-only cookies.
- Middleware-protected customer dashboard and send-transfer routes.
- Role-based admin page access; public registration can only create CUSTOMER accounts.
- Seed script for provisioning the first ADMIN account.
- Simulated transfer submission and admin approval/disapproval UI.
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

Copy `.env.example` to `.env.local`, then set:

- `DATABASE_URL`: Neon PostgreSQL connection string.
- `AUTH_SECRET`: random secret at least 32 characters (generate with `openssl rand -base64 32`).
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: first administrator details; password must be at least 12 characters.

Run database migrations and create the initial admin:

```bash
npx prisma migrate deploy
npx prisma generate
npm run db:seed
npm run dev
```

Open http://localhost:3000. Full instructions: [AUTHENTICATION.md](./AUTHENTICATION.md).

## Routes

| Route | Purpose | Access |
|---|---|---|
| `/` | Home | Public |
| `/login` | Customer/admin sign in | Public |
| `/register` | Customer registration | Public |
| `/dashboard` | Customer dashboard | Authenticated customer |
| `/send` | Submit simulated transfer | Authenticated customer |
| `/admin` | Review demo requests | ADMIN role only |
| `/track` | Public demo tracking | Public |

## Authentication API

- `POST /api/auth/register` — create a CUSTOMER account.
- `POST /api/auth/login` — verify credentials and issue session cookie.
- `POST /api/auth/logout` — clear the session cookie.
- `GET /api/auth/me` — return the current session user.

## Deployment on Vercel

1. Import the GitHub repository into Vercel.
2. Add `DATABASE_URL` and `AUTH_SECRET` as environment variables for Production, Preview and Development as needed.
3. Add `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` for the environment used to provision the initial admin.
4. Deploy, then run `npx prisma migrate deploy` against the target Neon database and run `npm run db:seed` once to provision the admin account.
5. Remove the temporary `ADMIN_PASSWORD` environment variable after seeding if it is not needed by future deployments.

Never commit `.env.local` or paste secrets into source control.

## Current limitations

Authentication is database-backed, but transfer requests and approval actions are still a browser-local simulation using localStorage. They are not yet shared across users/devices and are not protected by server-side transfer APIs. The project is not suitable for real remittance operations.

A real financial service additionally requires server-side transfer persistence, audited role-protected approval endpoints, security testing, fraud/AML controls, regulatory authorization and licensed payment partners.

## Author

**Samuel Esubalew** — Software Engineering / Full Stack Development

- [GitHub](https://github.com/Samimt1)
- [Portfolio](https://my-portfolia-woad.vercel.app/)

No open-source license has been added. Contact the repository owner for reuse permissions.
