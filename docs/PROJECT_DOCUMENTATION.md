# GreenBasket Frontend (`greenbasket-client`)

## 1. Project Name and Purpose

**GreenBasket** is the frontend web application for an online grocery and organic produce marketplace (`greenbasket-client`), built with Next.js App Router and TypeScript. This repository contains only the client-side presentation, routing, state/providers, and API integration layer; backend services reside separately in `greenbasket-server`.

---

## 2. Technology Stack

| Layer | Technology | Version / Notes |
| --- | --- | --- |
| Framework | Next.js (App Router, Turbopack) | `16.5.3` |
| UI Library | React / React DOM | `19.3.1` |
| Language | TypeScript (`strict: true`) | `^5` |
| Styling | Tailwind CSS + `tw-animate-css` | `4.3.3` (`@tailwindcss/turbopack`) |
| Component System | shadcn/ui (`base-nova`, neutral base, CSS variables) | `^4.24.1` (`@base-ui/react`) |
| Icons | Lucide React | `^1.94.0` |
| Utilities | `class-variance-authority`, `cn` | Installed via shadcn/ui |
| Linting | ESLint (`eslint-config-next/core-web-vitals`, `typescript`) | `^10` |
| Package Manager | `npm` | — |

---

## 3. Initial Project Setup

1. **Next.js Initialization**
   - Initialized inside `greenbasket-client` with TypeScript, App Router, `src/` directory, Tailwind CSS v4, ESLint, `@/*` import alias (`./src/*`), and `npm`.
2. **shadcn/ui Configuration**
   - Configured `components.json` (`style: "base-nova"`, `baseColor: "neutral"`, `cssVariables: true`, `iconLibrary: "lucide"`, `rsc: true`, `tsx: true`).
   - Generated `src/lib/utils.ts` (`cn` helper) and starter `src/components/ui/button.tsx`.
   - Updated `src/app/globals.css` with neutral surface tokens and an emerald/forest green GreenBasket primary/ring/chart palette for light and dark modes.
3. **Global Configuration**
   - `src/app/layout.tsx`: Configured `Geist` (`--font-sans`) and `Geist_Mono` (`--font-geist-mono`) via `next/font/google`, GreenBasket `metadata`, and responsive `viewport` settings.
   - `tsconfig.json`: TypeScript `strict: true` and `@/*` path mapping to `./src/*`.
   - `eslint.config.mjs`: Core Web Vitals and TypeScript ESLint rules.
4. **Environment Variables**
   - Added `.env.local.example` with `NEXT_PUBLIC_API_URL=http://localhost:5000/api`.
   - Copy `.env.local.example` to `.env.local` for local development.

---

## 4. Folder Structure

```text
greenbasket-client/
├── docs/
│   └── PROJECT_DOCUMENTATION.md
├── public/
│   └── images/                  # Static image assets
├── src/
│   ├── app/                     # Next.js App Router layouts, pages, global CSS
│   ├── components/
│   │   ├── ui/                  # shadcn/ui primitives
│   │   ├── shared/              # Reusable shared layout/UI components
│   │   └── features/            # Domain-specific feature components
│   ├── constants/               # App constants, navigation, roles, statuses
│   ├── hooks/                   # Custom React hooks
│   ├── lib/                     # Utilities (utils.ts), API client, validators
│   ├── providers/               # Context & client providers
│   ├── services/                # Backend API service modules
│   └── types/                   # TypeScript interfaces and API types
├── .env.local.example
├── components.json
├── eslint.config.mjs
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## 5. Shared Layout Component Architecture (Navbar & Footer)

The global navigation header and footer are separated into independent, single-responsibility component modules under `src/components/shared/`, backed by shared TypeScript interfaces (`src/types/navigation.ts`), navigation constants (`src/constants/navigation.ts`), and route helpers (`src/lib/navigation.ts`).

### Directory Structure

```text
src/components/shared/
├── navbar/
│   ├── Navbar.tsx           # Sticky top wrapper, brand logo, cart badge, auth/mobile orchestration
│   ├── DesktopNav.tsx       # Desktop navigation links (Home, Shop, conditional Dashboard)
│   ├── MobileNav.tsx        # Responsive Sheet drawer menu with links, cart badge, and auth actions
│   ├── ProfileDropdown.tsx  # Authenticated user DropdownMenu (Profile, Dashboard, Logout)
│   └── index.ts             # Barrel exports for Navbar module
└── footer/
    ├── Footer.tsx           # Main footer wrapper, brand summary, and copyright bar
    ├── FooterLinks.tsx      # Quick Navigation and Customer Support link columns
    ├── FooterSocials.tsx    # Social media icon links (Facebook, Instagram, LinkedIn, X)
    └── index.ts             # Barrel exports for Footer module
```

### Implementation Details

- **shadcn/ui Primitives Used:** `Button` (`src/components/ui/button.tsx`), `Badge` (`src/components/ui/badge.tsx`), `DropdownMenu` (`src/components/ui/dropdown-menu.tsx`), `Sheet` (`src/components/ui/sheet.tsx`), and `Separator` (`src/components/ui/separator.tsx`), all built on `@base-ui/react` with `lucide-react` icons.
- **Navbar States & Props:** `Navbar` accepts optional `user` (`NavbarUser | null`), `cartItemCount` (`number`), and `onLogout` (`() => void`) props so it works immediately in guest mode (`cartItemCount = 0`) and supports logged-in `Dashboard` + `ProfileDropdown` states without deep prop drilling. Active route styling is resolved via `usePathname()` and `isNavLinkActive()`.
- **Layout Integration:** `src/app/layout.tsx` imports `Navbar` from `@/components/shared/navbar` (wrapped in `Suspense` for Next.js 16 `cacheComponents` compatibility with `usePathname`) and `Footer` from `@/components/shared/footer`.

---

## 6. Authentication Pages (`/login` & `/register` — UI Only)

The `/login` and `/register` routes provide static, responsive UI interfaces built with `shadcn/ui` (`Card`, `Input`, `Label`, `Button`, `Separator`), Tailwind CSS, and `lucide-react` icons, styled in GreenBasket's white and forest-green theme. No authentication logic, form submission, validation, OAuth, or redirect behavior is currently wired.

### Page Files

```text
src/app/
├── login/page.tsx       # Login UI (Email, Password + Show/Hide toggle, Forgot Password text, Login & Google buttons, Register link)
└── register/page.tsx    # Registration UI (Full Name, Email, Photo URL, Password + Show/Hide toggle, Role cards, Register & Google buttons, Login link)
```

---

## 7. Future Development Phases

- **Phase 1 — Core Foundation & Layout**: Shared API client (`src/lib/`), auth/cart providers (`src/providers/`), shared shell components (`Navbar`, `Footer`), and UI primitives in `src/components/ui/`.
- **Phase 2 — Authentication & User Accounts**: Implement authentication logic, form validation, OAuth integration, and session handling against `greenbasket-server`.
- **Phase 3 — Catalog & Storefront**: Product listing, search, filtering, categories, and product detail views.
- **Phase 4 — Cart, Checkout & Orders**: Persistent cart state, checkout flow, order summary, and order history.
- **Phase 5 — Role-Based Dashboards & Polish**: Customer/seller/admin dashboards, responsive QA, error/loading states, and production build verification.

---

## 8. Assignment-10 Requirements Checklist

> Note: An Assignment-10 PDF was not present in the workspace during initialization. Update the feature-specific items below once the Assignment-10 PDF is available.

### Infrastructure, Layout & Auth UI (Completed)
- [x] Next.js App Router initialized in `greenbasket-client` with `src/` and `@/*` alias
- [x] TypeScript strict mode (`"strict": true`) configured
- [x] Tailwind CSS v4 configured in `src/app/globals.css`
- [x] shadcn/ui initialized (`components.json`, `src/lib/utils.ts`, `src/components/ui/`, `lucide-react`)
- [x] GreenBasket-compatible neutral + emerald theme tokens in `src/app/globals.css`
- [x] Global `metadata`, `viewport`, and font setup in `src/app/layout.tsx`
- [x] Base directory structure (`components/`, `hooks/`, `lib/`, `services/`, `types/`, `constants/`, `providers/`, `public/images/`, `docs/`)
- [x] `.env.local.example` created with `NEXT_PUBLIC_API_URL=http://localhost:5000/api`
- [x] Project documentation created at `docs/PROJECT_DOCUMENTATION.md`
- [x] Modular `Navbar` and `Footer` component suites built and integrated into `src/app/layout.tsx`
- [x] Responsive `/login` and `/register` UI pages implemented without authentication logic

### Pending Assignment-10 Feature Requirements (Next Steps)
- [ ] Review Assignment-10 PDF specification and verify any additional route/role details
- [ ] Implement authentication, validation, and backend integration against `greenbasket-server`
- [ ] Build storefront, cart/checkout, and role-based dashboard pages
- [ ] Complete end-to-end testing and production build validation
