# WhatsApp phone OTP setup

EthioRemit uses Meta WhatsApp Cloud API authentication templates. Access tokens and phone-number IDs are server-only secrets. Never prefix them with NEXT_PUBLIC_ or commit them.

## Meta setup
1. Create or select a Meta Business Portfolio and Meta Developer app.
2. Add the WhatsApp product and connect a WhatsApp Business Account.
3. In WhatsApp Manager, create an Authentication message template with a Copy Code OTP button. Use a name such as ethioremit_phone_otp and language en_US.
4. Submit the template and wait for Meta approval. The exact name and language must match the environment variables.
5. Create a system-user access token with whatsapp_business_messaging permission and access to the WABA.
6. For development, use Meta's test sender and an allowed test recipient. Production delivery requires a configured business account, sender and approved template.

See Meta's WhatsApp Cloud API collection: https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api

## Environment variables
Set these locally and in Vercel Project Settings → Environment Variables:
- DATABASE_URL: Neon PostgreSQL connection string.
- AUTH_SECRET: random secret of at least 32 characters.
- WHATSAPP_ACCESS_TOKEN: Meta system-user access token.
- WHATSAPP_PHONE_NUMBER_ID: sender's Phone Number ID, not the visible number.
- WHATSAPP_API_VERSION: a currently supported Graph API version from Meta API Setup.
- WHATSAPP_OTP_TEMPLATE_NAME: exact approved authentication template name.
- WHATSAPP_OTP_TEMPLATE_LANGUAGE: exact approved language, usually en_US.

## Migrate and deploy
Run npm install, npx prisma migrate deploy, npx prisma generate, and npm run build. Run the migration against the Neon database used by the deployment. Add the WhatsApp variables to Vercel for Production and Preview, then redeploy.

## OTP security
- Six-digit codes use Node's cryptographic random generator.
- Neon stores only HMAC-SHA256 hashes; plaintext codes are sent to WhatsApp and never logged.
- Codes expire after 5 minutes and allow at most 5 attempts.
- Resend cooldown is 60 seconds, with a maximum of 3 sends per hour per account.
- Codes are single-use. Success sets User.phoneVerifiedAt.
- Middleware blocks unverified users from /send; the transfer API independently checks the current database state.
- OTP state, expiry, attempts and send limits persist in Neon.

Ethiopian local phone formats such as 0911234567 and 911234567 normalize to +251911234567. International numbers should include their country code.

## Troubleshooting
- Template error: confirm the template is approved, Authentication category, and name/language match.
- Permission error: confirm whatsapp_business_messaging permission and WABA access.
- Recipient not receiving: use a permitted test recipient and check WhatsApp Manager delivery diagnostics.
- Version error: set WHATSAPP_API_VERSION to a supported Graph API version.
- On provider failure, the pending challenge is expired so an unsent code cannot be used.

This is an educational transfer simulator. Phone verification does not authorize real remittance or payment processing.
