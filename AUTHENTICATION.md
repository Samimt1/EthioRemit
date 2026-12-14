# EthioRemit authentication setup

Authentication uses Prisma + PostgreSQL (Neon), bcrypt password hashing, signed JWT sessions, and HTTP-only cookies.

## 1. Configure environment

Copy `.env.example` to `.env.local` and set:

- `DATABASE_URL`: Neon PostgreSQL connection string.
- `AUTH_SECRET`: random secret of at least 32 characters (generate with `openssl rand -base64 32`).
- `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`: initial admin bootstrap credentials. Use a unique strong password of at least 12 characters.

Never commit `.env.local` or expose secrets in browser code.

## 2. Install and migrate

```bash
npm install
npx prisma migrate deploy
npx prisma generate
```

For a fresh development database, `npx prisma migrate dev` is also supported.

## 3. Create the first administrator

Set the three ADMIN variables in your local environment, then run:

```bash
npm run db:seed
```

Registration always creates a CUSTOMER. It is not possible to select ADMIN through the public registration form.

## 4. Configure Vercel

In Project Settings → Environment Variables, add `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` for the required environments. Run the seed command once against the production database using those administrator values. Redeploy after adding environment variables.

## Security behavior

- Passwords are hashed with bcrypt (12 rounds); plaintext passwords are never stored.
- Session cookie is HTTP-only, SameSite=Lax, Secure in production, and expires after seven days.
- Middleware verifies signed sessions and restricts /dashboard, /send, and /admin.
- Only a seeded ADMIN can open /admin. Public registration always assigns CUSTOMER.
- Logout clears the session cookie.

This is application authentication, not authorization to provide real remittance services. Transfer storage and payment processing remain a separate implementation; do not process real funds with this educational prototype.
