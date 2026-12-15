# EthioRemit authentication setup

Authentication uses Prisma + Neon PostgreSQL, bcrypt password hashing, signed JWT sessions, and HTTP-only cookies. Customer registration includes WhatsApp phone verification; customers must verify before opening the send-transfer page.

## Configure
Copy .env.example to .env. Configure DATABASE_URL, AUTH_SECRET, WhatsApp Cloud API variables, and administrator bootstrap credentials. See WHATSAPP-OTP-SETUP.md for Meta setup. Never commit .env or expose secrets in browser code.

## Install, migrate and seed
Run npm install, npx prisma migrate deploy, npx prisma generate, and npm run db:seed. Registration always creates CUSTOMER accounts. Admin users are provisioned separately.

## Security behavior
- Passwords are hashed with bcrypt (12 rounds).
- Session cookies are HTTP-only, SameSite=Lax, Secure in production, and expire after seven days.
- Phone numbers are normalized to E.164 and uniquely indexed.
- Neon stores HMAC-SHA256 OTP hashes, never plaintext OTPs.
- OTP expiry is 5 minutes, maximum 5 attempts per code, 60-second resend cooldown, and 3 sends per hour.
- Successful codes are single-use and set phoneVerifiedAt.
- Middleware blocks unverified customers from /send; the transfer API independently checks current database verification state.
- Administrators do not require customer phone verification.

Transfer requests remain a browser-local educational simulation. No funds are collected, moved, or paid out.
