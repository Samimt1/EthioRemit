# EthioRemit

A responsive Next.js international money transfer **simulation**.

**Educational demonstration only.** No real transfers, real banking, authentication, or regulated financial services. The exchange rate and fee are illustrative.

## Run

```bash
npm install
npm run dev
```

Visit http://localhost:3000. Use the sample transfer reference `ETR-2026-10021`.

## Pages

- `/` — landing page and exchange calculator
- `/send` — simulated transfers
- `/track` — transaction tracking
- `/dashboard` — browser-local transaction history
- `/admin` — fictional admin overview

Built with Next.js, React, TypeScript and CSS. Demo data is stored only in browser localStorage and is not accessible to other devices. No sensitive information should be entered.
