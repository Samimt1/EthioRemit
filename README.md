# 🌍 EthioRemit

**A modern international money transfer simulation built with Next.js, React and TypeScript.**

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)
![Vercel](https://img.shields.io/badge/Hosted_on-Vercel-black?logo=vercel)
![Mode](https://img.shields.io/badge/Mode-Educational_Demo-FBD330)

## 🚀 Live deployment

- **[Open EthioRemit](https://ethioremit.vercel.app)**
- [Customer dashboard](https://ethioremit.vercel.app/dashboard)
- [Admin approval center](https://ethioremit.vercel.app/admin)
- [GitHub repository](https://github.com/Samimt1/EthioRemit)

## Overview

EthioRemit is an educational fintech portfolio project demonstrating a remittance journey to Ethiopia. Customers can submit fictional transfer requests, an admin can approve or disapprove them, and the customer dashboard and tracking page display the decision.

> **Important:** This is a browser-local simulation, not a licensed financial service. It is not affiliated with Western Union or any bank or payment provider. No real funds are collected, held or transferred. Use fictional information only.

## ✨ Features

- Responsive fintech landing page and USD/ETB illustrative calculator.
- Demo login interface with sample credentials (not real authentication).
- Simulated transfer creation and tracking reference.
- **Admin approval workflow:** new customer requests enter Pending Approval.
- **Approve / Disapprove actions:** admin can optionally add a decision note.
- Customer dashboard shows Pending Approval, Approved and Disapproved statuses and admin notes.
- Tracking page reflects the admin decision.
- Browser localStorage persistence for demo records.
- Admin overview with pending queue and transaction summary.

## Approval workflow

```mermaid
flowchart TD
 A[Customer submits transfer] --> B[Pending Approval]
 B --> C[Admin reviews request]
 C -->|Approve| D[Approved]
 C -->|Disapprove| E[Disapproved]
 D --> F[Customer dashboard and tracking update]
 E --> F
```

1. Customer opens **Send money**, enters fictional recipient and amount, then submits the request.
2. The request appears as **Pending Approval** in the customer dashboard and admin approval center.
3. Admin opens **Admin demo**, reviews the request, optionally enters a note, then selects **Approve request** or **Disapprove**.
4. The updated status and admin note appear in the customer dashboard and transfer tracking page.

## Technology

- Next.js 15 App Router, React 19, TypeScript 5
- Custom responsive CSS and Lucide React icons
- React Context for client-side transfer state
- Browser localStorage for demo persistence
- Vercel deployment

## Routes

| Page | Route |
|---|---|
| Home | [/] (https://ethioremit.vercel.app/) |
| Demo login | [/login](https://ethioremit.vercel.app/login) |
| New transfer | [/send](https://ethioremit.vercel.app/send) |
| Customer dashboard | [/dashboard](https://ethioremit.vercel.app/dashboard) |
| Admin approval center | [/admin](https://ethioremit.vercel.app/admin) |
| Transfer tracking | [/track](https://ethioremit.vercel.app/track) |

## Run locally

Requirements: Node.js 22 LTS recommended and npm.

```bash
git clone https://github.com/Samimt1/EthioRemit.git
cd EthioRemit
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run lint
npm run build
npm start
```

No environment variables or external API keys are required for this demo.

## Demo login

- Email: `demo@ethioremit.example`
- Password: `Demo1234!`

The sample login is not secure authentication and does not protect routes.

## Important limitations

- Customer and admin actions run in the same browser's localStorage. This is not a multi-user system: a customer using another device/browser will not share requests with the admin.
- The admin route is public and has no server-side role protection. Anyone can access the demo approval controls.
- There is no database, real authentication, audit trail, payment gateway, payout or live exchange rate.
- Approving a request only changes its demo status; it does not move money or mark a payout as settled.
- Do not enter real personal, identity, banking or payment information.

A production system needs a shared database, authenticated customer and admin roles, server-side authorization, immutable audit records, secure APIs, validation, fraud/AML controls, regulatory approvals and licensed payment partners. Approval must be enforced on the server, never only in client-side UI.

## Future roadmap

- [x] Transfer request and tracking UI
- [x] Admin approve/disapprove demo workflow
- [x] Customer-visible decision status and note
- [ ] Real authentication and protected customer/admin roles
- [ ] PostgreSQL and Prisma persistence
- [ ] Server-side approval endpoints and audit log
- [ ] Payment provider sandbox integration
- [ ] Security review and automated tests

## Author

**Samuel Esubalew** — Software Engineering / Full Stack Development

- [GitHub](https://github.com/Samimt1)
- [Portfolio](https://my-portfolia-woad.vercel.app/)

## License

No open-source license has been added. Contact the repository owner for reuse permissions.
