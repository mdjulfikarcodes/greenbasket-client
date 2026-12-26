# GreenBasket Client

GreenBasket is a full-stack grocery shopping platform with customer, store manager, and admin dashboards. This repository contains the frontend application and its Better Auth integration.

## Features

- Home page with featured products, offers, and categories
- Product search, filtering, sorting, and pagination
- Product details, shopping cart, and checkout
- Customer registration, login, and order history
- Customer, store manager, and admin dashboards
- Store manager order and profile management
- Admin management of store managers and transactions
- Cash on delivery and SSLCommerz payment flow
- Responsive layouts and custom not-found page

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS v4
- shadcn/ui
- Better Auth
- MongoDB

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB connection string
- GreenBasket backend running locally or at a public URL

### Installation

```bash
git clone <frontend-repository-url>
cd greenbasket-client
npm install
```

### Environment Variables

Create `.env.local` in the project root. Configure the MongoDB connection, Better Auth secret and URL, backend API URL, and Google OAuth credentials if using Google sign-in.

Use the exact variable names referenced in the project. Never commit secrets or `.env.local`.

### Run Locally

```bash
npm run dev
```

Open https://greenbasket-client-one.vercel.app/.

Start the backend on port 5000 and ensure the frontend API URL points to it.

## Authentication

Better Auth runs in the Next.js application under `/api/auth/[...all]`. Public registration supports customers and store managers. Admin access is not available through public registration.

The backend verifies sessions through a server-to-server integration.

## Deployment

Deploy the client to Vercel and configure the production environment variables. Update the backend URL, authentication URL, and OAuth callback settings to match the deployed domains.

## Related Project

The GreenBasket server provides catalog, order, payment, dashboard, and AI assistant APIs.