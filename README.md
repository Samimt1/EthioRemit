# 🌍 EthioRemit

**A modern international money transfer simulation built with Next.js, React and TypeScript.**

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![Vercel](https://img.shields.io/badge/Hosted_on-Vercel-black?logo=vercel)
![Mode](https://img.shields.io/badge/Mode-Educational_Demo-FBD330)

## 🚀 Live deployment

- **[Open EthioRemit](https://ethioremit.vercel.app)**
- [GitHub repository](https://github.com/Samimt1/EthioRemit)
- [API health endpoint](https://ethioremit.vercel.app/api/health)

## Overview

EthioRemit is an educational fintech portfolio project inspired by international remittance services. It demonstrates a customer journey for sending money to Ethiopia, from a transfer quote to transaction tracking and operational reporting. Its original yellow-and-dark visual identity, responsive layouts and interactive forms make the experience accessible on desktop and mobile.

> **Important:** EthioRemit is a simulation, not a licensed financial service. It is not affiliated with Western Union or any bank or payment provider. No real funds are collected, held or transferred. Use fictional information only.

## ✨ Features

| Feature | Implementation |
| --- | --- |
| Responsive landing page | Modern fintech interface and mobile navigation |
| Demo login | Sample credentials, password visibility and dashboard navigation |
| Exchange calculator | Illustrative USD-to-ETB conversion and fee preview |
| Transfer simulator | Amount validation, fictional recipient and delivery method |
| Delivery options | Simulated bank deposit, mobile wallet and cash pickup |
| Transfer tracking | Unique reference and simulated status timeline |
| Customer dashboard | Transaction history, volume and status metrics |
| Admin preview | Read-only transaction overview and aggregate metrics |
| Local persistence | Browser localStorage and sample records |
| API | Health check and demo configuration endpoints |

## 🛠 Technology stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| Frontend | React 19 |
| Language | TypeScript 5 |
| Styling | Custom responsive CSS |
| Icons | Lucide React |
| State | React Context and hooks |
| Demo storage | Browser localStorage |
| API | Next.js Route Handlers |
| Deployment | Vercel |
| Version control | Git and GitHub |

## Architecture

```mermaid
flowchart TD
    A[Customer browser] --> B[Next.js pages]
    B --> C[React Context]
    C --> D[Browser localStorage]
    C --> E[Demo calculator and sample records]
    B --> F[Next.js API route handlers]
    F --> G[Health and demo configuration]
```

The transfer simulator runs in the browser. The API does not persist or execute financial transactions. The admin preview is public and is not an authenticated administration system.

## 📁 Project structure

```text
EthioRemit/
├── app/
│   ├── api/
│   │   ├── health/route.ts
│   │   └── transfers/route.ts
│   ├── login/
│   │   ├── page.tsx
│   │   └── login.module.css
│   ├── admin/page.tsx
│   ├── dashboard/page.tsx
│   ├── send/page.tsx
│   ├── track/page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── Nav.tsx
│   └── Store.tsx
├── lib/
│   └── demo.ts
├── next.config.ts
├── next-env.d.ts
├── package.json
├── tsconfig.json
├── .gitignore
└── README.md
```

## Getting started

### Prerequisites

- Node.js 22 LTS recommended
- npm
- Git

### Installation

```bash
git clone https://github.com/Samimt1/EthioRemit.git
cd EthioRemit
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

No environment variables, external API keys or database credentials are required for this demo.

### Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run TypeScript type checking |
| `npm run build` | Create an optimized production build |
| `npm start` | Serve the production build |

## Application pages

| Page | Route |
| --- | --- |
| [Demo login](https://ethioremit.vercel.app/login) | `/login` |
| [Home](https://ethioremit.vercel.app/) | `/` |
| [Send money](https://ethioremit.vercel.app/send) | `/send` |
| [Track transfer](https://ethioremit.vercel.app/track) | `/track` |
| [Customer dashboard](https://ethioremit.vercel.app/dashboard) | `/dashboard` |
| [Admin preview](https://ethioremit.vercel.app/admin) | `/admin` |

## Demo login

Visit [the login page](https://ethioremit.vercel.app/login) and use the sample account: `demo@ethioremit.example` / `Demo1234!`. These public fictional credentials are checked locally and are not sent or saved. Successful demo sign-in navigates to the dashboard; it does not create an authenticated session or restrict routes.

## Demo workflow

1. Open the homepage and enter a USD amount.
2. Review the illustrative exchange rate and fee.
3. Open Send money and enter the desired amount and fictional recipient.
4. Select a simulated delivery method.
5. Create the demo transfer and save its reference.
6. View the tracking result and transaction dashboard.

**Sample tracking reference:** `ETR-2026-10021`

**Example quote:** Sending USD 100 at the fictional rate of 150 ETB/USD yields ETB 15,000. The fictional fee is USD 2.50, making the simulated total USD 102.50.

New records are saved only in the current browser. Their initial status is Processing; there is no automatic settlement or payout.

## API documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/api/health` | Application health and demo mode |
| GET | `/api/transfers` | Illustrative rate, fee and storage information |
| POST | `/api/transfers` | Returns HTTP 501; real transfers are disabled |

```bash
curl https://ethioremit.vercel.app/api/health
curl https://ethioremit.vercel.app/api/transfers
```

Example health response:

```json
{
  "status": "ok",
  "app": "EthioRemit",
  "mode": "demo",
  "realMoneyTransfers": false
}
```

## Deploy on Vercel

1. Fork or clone this repository.
2. Import the repository into [Vercel](https://vercel.com/new).
3. Select Next.js as the framework preset.
4. Use the repository root and default install/build settings.
5. Deploy. No environment variables are needed for the demo.

The original project is connected to the main branch for Git-based deployment. Deployment access may depend on the Vercel project's protection settings.

## Testing checklist

- Run the TypeScript check and production build.
- Verify the layout on desktop and mobile.
- Test valid and invalid transfer amounts.
- Create a fictional transfer and track its reference.
- Reload the browser to verify local persistence.
- Verify that an unknown reference returns a not-found message.
- Check the health endpoint and confirm that real transfers are disabled.

## 🔮 Development roadmap

- [x] Responsive fintech landing page
- [x] Transfer calculator and simulator
- [x] Tracking and customer dashboard
- [x] Read-only admin preview
- [x] Vercel deployment
- [x] Demo login interface
- [ ] Real registration, authentication and role-based authorization
- [ ] PostgreSQL and Prisma persistence
- [ ] Double-entry ledger and idempotent transaction processing
- [ ] Agent dashboard and simulated cash pickup workflow
- [ ] KYC/AML and fraud screening
- [ ] Licensed payment-provider sandbox integrations
- [ ] Automated unit, integration and end-to-end tests
- [ ] Security review, monitoring and reconciliation

## Security and compliance

The current project must not be used for actual financial services or sensitive customer information. Production operation would require secure authentication, authorization, encrypted storage, a financial ledger, audited integrations, reconciliation, applicable regulatory approvals and licensed partners. The exchange rate is not live. No real banking, wallet balances, or identity verification are implemented.

## Contributing

Issues and suggestions are welcome. For changes, create a branch, run the type check and build, then submit a pull request. Do not commit credentials or personal financial information.

## Author

**Samuel Esubalew** — Software Engineering / Full Stack Development

- [GitHub](https://github.com/Samimt1)
- [Portfolio](https://my-portfolia-woad.vercel.app/)

## License

No explicit open-source license has been added. Contact the repository owner for reuse permissions.

---

**EthioRemit — Money moves. So do you.**

Educational fintech demonstration · Built with Next.js and TypeScript.
