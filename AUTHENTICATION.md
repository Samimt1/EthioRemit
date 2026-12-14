# EthioRemit authentication setup

Authentication uses Prisma + PostgreSQL (Neon), bcrypt password hashing, signed JWT sessions, and HTTP-only cookies.

## 1. Configure environment

Copy `.env.example` to `.env` in the project root and set:

- `DATABASE_URL`: Neon PostgreSQL connection string.
- `AUTH_SECRET`: random secret of at least 32 characters (generate with `openssl rand -base64 32`).
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: initial admin bootstrap credentials. Use a unique strong password of at least 12 characters.

Never commit `.env` or expose secrets in browser code. The repository .gitignore already excludes it.

## 2. Install and migrate

```bash
npm install
npx prisma migrate deploy
npx prisma generate
```

For a fresh development database, `npx prisma migrate dev` is also supported.

## 3. Create the first administrator

Set the three ADMIN variables in `.env`, then run:

```bash
npm run db:seed
```

Registration always creates a CUSTOMER. It is not possible to select ADMIN through the public registration form.

## 4. Configure Vercel

In Project Settings → Environment Variables, add `DATABASE_URL` and `AUTH_SECRET` for Production, Preview, and Development as needed. Set the three ADMIN variables temporarily for the environment used to provision the first admin. Run the migration and seed commands from your local terminal using the production database URL in your local `.env`. Then redeploy.

Never paste database credentials or secrets into GitHub or public chat.

## Security behavior

- Passwords are hashed with bcrypt (12 rounds); plaintext passwords are never stored.
- Session cookie is HTTP-only, SameSite=Lax, Secure in production, and expires after seven days.
- Middleware verifies signed sessions and restricts /dashboard, /send, and /admin.
- Only a seeded ADMIN can open /admin. Public registration always assigns CUSTOMER.
- Logout clears the session cookie.

This is application authentication, not authorization to provide real remittance services. Transfer storage and payment processing remain a separate implementation; do not process real funds with this educational prototype.
