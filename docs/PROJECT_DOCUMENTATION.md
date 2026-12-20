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
| Authentication | Better Auth server (Next.js) + client, MongoDB adapter | `1.7.30` |
| Database (auth) | MongoDB via `mongodb` driver | `^7.10.1` |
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
   - Copy `.env.local.example` to `.env.local` (or `.env`) for local development. Authentication server secrets (`BETTER_AUTH_SECRET`, `MONGODB_URI`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`) are server-only environment variables; `NEXT_PUBLIC_AUTH_BASE_URL` is the only public auth variable and points at the Next.js app origin.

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
│   ├── Navbar.tsx           # Sticky top wrapper, brand logo, cart badge, Better Auth session state, logout
│   ├── DesktopNav.tsx       # Desktop navigation links (Home, Shop, role-based Dashboard for authenticated users)
│   ├── MobileNav.tsx        # Responsive Sheet drawer menu with links, cart badge, session state, and auth actions
│   ├── ProfileDropdown.tsx  # Authenticated user DropdownMenu (avatar/image, name, role, Profile, Dashboard, Logout)
│   ├── NavbarAvatar.tsx     # Shared profile image with initials fallback
│   └── index.ts             # Barrel exports for Navbar module
└── footer/
    ├── Footer.tsx           # Main footer wrapper, brand summary, and copyright bar
    ├── FooterLinks.tsx      # Quick Navigation and Customer Support link columns
    ├── FooterSocials.tsx    # Social media icon links (Facebook, Instagram, LinkedIn, X)
    └── index.ts             # Barrel exports for Footer module
```

### Implementation Details

- **shadcn/ui Primitives Used:** `Button` (`src/components/ui/button.tsx`), `Badge` (`src/components/ui/badge.tsx`), `DropdownMenu` (`src/components/ui/dropdown-menu.tsx`), `Sheet` (`src/components/ui/sheet.tsx`), and `Separator` (`src/components/ui/separator.tsx`), all built on `@base-ui/react` with `lucide-react` icons.
- **Navbar Authentication Integration:** `Navbar` uses the existing Better Auth client (`useSession`) to reactively derive the authenticated user and role from the backend session. While the session is loading it displays skeleton placeholders. Guests see Home, Shop, Login, Register, and the cart badge; authenticated users see Home, Shop, Dashboard, cart, and the `ProfileDropdown`, with Login/Register hidden. The Dashboard link and dropdown destination use `getDashboardPathForRole()` from `src/lib/roles.ts` (`ADMIN` → `/dashboard/admin`, `STORE_MANAGER` → `/dashboard/store-manager`, `NORMAL_USER` → `/dashboard/customer`) without duplicating role mapping logic. Logout uses Better Auth `signOut`, and the session atom updates the Navbar automatically without a manual refresh.
- **Profile Dropdown & Mobile Navigation:** `ProfileDropdown` displays the user's profile image (initials fallback), name, email, role badge, Dashboard link, Profile link, and Logout action. `MobileNav` mirrors the same session-aware guest/authenticated states, shows the user's image/name/role, uses the role-based Dashboard link, closes the Sheet drawer after clicking any navigation link, and includes loading skeletons while the session is checked.
- **Active Route Styling:** Active navigation styling is resolved via `usePathname()` and `isNavLinkActive()` against the resolved role-based Dashboard path.
- **Layout Integration:** The root layout (`src/app/layout.tsx`) provides the document shell and global `Footer` only. Storefront pages live in the `src/app/(site)/` route group, whose layout (`src/app/(site)/layout.tsx`) renders the main `Navbar` inside `Suspense` for Next.js 16 `cacheComponents` compatibility with `usePathname`. Dashboard routes remain outside that group, so the main website Navbar is never rendered on `/dashboard`, `/dashboard/admin`, `/dashboard/store-manager`, or `/dashboard/customer`; those routes keep the existing Dashboard Sidebar, Dashboard Header, profile section, and content layout. `Navbar` only requires the optional `cartItemCount` prop (default `0`) so existing cart behavior is unchanged.

---

## 6. Authentication Pages (`/login` & `/register`) and Better Auth Server

The `/login` and `/register` routes use the Better Auth client against the Better Auth server now hosted inside this Next.js app at `/api/auth/[...all]`. The previous Express backend auth (`greenbasket-server`) remains in place and untouched during this migration step so it stays available until the frontend-hosted setup is verified; both servers use the identical `BETTER_AUTH_SECRET`, MongoDB database, and default Better Auth collection names (`user`, `session`, `account`, `verification`), so existing users and sessions remain compatible with either server.

### Better Auth Server, Client & Utilities

```text
src/
├── app/api/auth/[...all]/route.ts  # Better Auth Next.js route handler (toNextJsHandler)
├── lib/
│   ├── auth.ts        # Server-only betterAuth config: MongoDB adapter, email/password, Google, role/isActive fields + hooks
│   ├── db.ts          # Shared MongoClient/Db singleton (global-cached for dev HMR), DB name resolution mirroring the backend
│   ├── auth-client.ts # createAuthClient (same-origin /api/auth by default, NEXT_PUBLIC_AUTH_BASE_URL override), credentials: "include", role field inference, signIn/signUp/signOut/useSession/getSession exports
│   └── auth-utils.ts  # Login/register form validation, safe redirect resolution, role-based home paths, and auth error message helpers
```

- **Server config (`src/lib/auth.ts`, server-only — never import from client components):** Mirrors `greenbasket-server/src/lib/auth.ts` exactly: `basePath: "/api/auth"`, MongoDB adapter with `transaction: false` (standalone MongoDB has no multi-document transactions), email/password (`minPasswordLength: 6`, `maxPasswordLength: 128`), conditional Google provider (enabled only when both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set), `role` additional field (`NORMAL_USER`/`STORE_MANAGER` public roles only, default `NORMAL_USER`, validated by `roleInputValidator` + user-create hook so public registration can never create `ADMIN`), `isActive` additional field (`input: false`, default `true`), user-update hook rejecting role changes, and a session-create hook blocking deactivated `STORE_MANAGER` accounts. Cookie attributes and secure-cookie behaviour match the previous backend (`NODE_ENV=production` gated). `nextCookies()` is registered as the last plugin for correct Next.js cookie handling.
- **MongoDB (`src/lib/db.ts`):** Reads `MONGODB_URI`, resolves the database name from the connection string (falling back to `greenbasket`, identical to the backend), and caches the `MongoClient`/`Db` on `globalThis` so dev hot reloads reuse one connection. No collections are created, renamed, or deleted by this setup code.
- **Route handler (`src/app/api/auth/[...all]/route.ts`):** Exports `GET`/`POST` from `toNextJsHandler(auth)` (`better-auth/next-js`), the official App Router integration for the installed Better Auth `1.7.30`. No `runtime`/`dynamic` segment exports are set because `cacheComponents` is enabled.
- **Trusted origins:** The frontend origin (`BETTER_AUTH_URL`, default the app origin `http://localhost:3000`) is trusted; optional `CLIENT_URL` adds an extra trusted origin.
- **Migration compatibility (verified read-only):** The existing database (`greenbasket`) contains the default Better Auth collections `user` (2 documents: `ADMIN`, `STORE_MANAGER`), `session` (11), `account` (4), and `verification` (1), plus business collections. Because the new server uses the same secret and default collection names, previously issued session cookies and stored credentials remain valid; no data migration, deletion, or collection rename is required. The Express backend's business APIs (`NEXT_PUBLIC_API_URL`) are unaffected and keep validating sessions through the shared database/secret until a later migration step retires backend auth.
- **Login, Registration, Session & Role Protection (Migration Step 2 verification):** The existing UI/client were verified end-to-end against the frontend-hosted auth server with temporary browser-test accounts (created through the real Register/Login UI, then deleted; no existing user data was modified). No source changes were required.
  - **Login flow:** `/login` validates email/password client-side, disables inputs/buttons with a spinner while pending (duplicate submits are ignored), calls `signIn.email`, surfaces the server message on failure (verified: wrong password shows `Invalid email or password` toast and stays on `/login`), and on success reads the role from the returned session user — never from form input — then redirects to a safe local `redirect` target if present, otherwise `getRoleHomePath(role)` (`ADMIN` → `/dashboard/admin`, `STORE_MANAGER` → `/dashboard/store-manager`, `NORMAL_USER` → `/dashboard/customer`). Verified live: temporary `NORMAL_USER` landed on `/dashboard/customer` and temporary `STORE_MANAGER` on `/dashboard/store-manager`. The `?oauth=1` callback path resolves the session via `getSession()` and redirects by the same session role.
  - **Registration flow:** `/register` collects full name, email, photo URL, password, and role (`NORMAL_USER`/`STORE_MANAGER` cards only — no `ADMIN` option exists in the UI), with inline validation (verified: weak password shows `Password must contain at least 6 characters, one uppercase letter.` and never submits). Successful registration calls `signUp.email` (server re-validates the role; direct API `ADMIN` sign-up returns `400 Role must be either NORMAL_USER or STORE_MANAGER.`), shows `Account created successfully. Please log in.`, and navigates to `/login`; Better Auth may also establish a session immediately, so Navbar can show the authenticated state right after registering. Duplicate emails are rejected by the server and surfaced verbatim (verified toast: `User already exists. Use another email.`).
  - **Session management:** `useSession()` from the shared Better Auth client is the single session source for Navbar and dashboards (nanostores-based; no duplicate per-component session polling, and `getSession()` is only called for the OAuth callback on `/login`). Verified: `GET /api/auth/get-session` returns the logged-in user/role, persistence across a full browser reload on the dashboard, and `null` after logout. Missing/expired sessions resolve to no user, which the dashboard guard turns into a login redirect (expired-token expiry itself was not tampered with in the database).
  - **Role-based protection:** `DashboardShell` renders a loading skeleton while `isPending`, redirects unauthenticated users to `/login?redirect=<intended-path>`, shows `DashboardAccessDenied` (with a link to the user's own dashboard and sign-out) when `normalizeAppRole(session.user.role)` does not match `getRequiredRoleForPath(pathname)`, and only then renders sidebar/header/content. Verified live: unauthenticated visits to `/dashboard/customer` and `/dashboard/admin` redirected to login with the correct `redirect` target; `NORMAL_USER` was denied on Store Manager and Admin dashboards; `STORE_MANAGER` was denied on Customer and Admin dashboards. `ADMIN` login itself was not tested because no authorized ADMIN credentials were available and existing data must not be modified to obtain one; the ADMIN mapping (`/dashboard/admin`) is covered by the same code path. Frontend guards are UX only — backend authorization remains authoritative.
  - **Logout behavior:** Navbar profile-dropdown logout calls Better Auth `signOut()`, refreshes the session atom (Navbar immediately shows Login/Register again while staying on the current storefront page), and `session` becomes `null`. Dashboard logout (sidebar/header) calls `signOut()`, shows `Logged out successfully.`, and navigates to `/login` (the shell's unauthenticated guard then appends `?redirect=<previous-dashboard>`, so a subsequent login returns to that dashboard if the role matches).

### Login Page (`/login`)

- Email and password inputs with inline validation and show/hide password toggle.
- Loading state on submit buttons and toast notifications for success and errors.
- Email login via Better Auth `signIn.email`.
- Redirect after login: a valid local `redirect` / `callbackURL` query parameter takes priority; otherwise `ADMIN` redirects to `/dashboard/admin`, `STORE_MANAGER` redirects to `/dashboard/store-manager`, and `NORMAL_USER` redirects to `/dashboard/customer`.
- Google sign-in via Better Auth `signIn.social` (`provider: "google"`).
- Forgot Password remains a non-functional UI link because no password reset flow is configured.

### Register Page (`/register`)

- Full Name, Email, Photo URL, Password, and Role (`NORMAL_USER` / `STORE_MANAGER`) fields with inline validation errors.
- Password rules: at least 6 characters, at least one uppercase letter, and at least one lowercase letter.
- Show/hide password toggle, loading state, and success/error toast notifications.
- Email registration via Better Auth `signUp.email` with `name`, `email`, `password`, `image`, and `role`.
- Redirects to `/login` after successful registration.
- Google social sign-in via Better Auth `signIn.social` (`provider: "google"`).

### Environment Variables

- `NEXT_PUBLIC_AUTH_BASE_URL` (public, optional) — client base URL override; when unset the client uses the same origin (`/api/auth`). Locally set to the Next.js origin (`http://localhost:3000`).
- `BETTER_AUTH_URL` (server) — public base URL of the frontend-hosted auth server (`http://localhost:3000` locally); also the default trusted origin.
- `BETTER_AUTH_SECRET` (server secret, ≥ 32 chars) — must match the previous backend secret during migration so existing sessions stay valid.
- `MONGODB_URI` (server secret) — same MongoDB database/credentials as the backend; never exposed to the client.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` (server secrets, optional pair) — enable Google sign-in only when both are set. The Google OAuth redirect URI changes with the host: register `http://localhost:3000/api/auth/callback/google` (or the deployed equivalent) in the Google Cloud console, replacing the old `http://localhost:5000/api/auth/callback/google` backend URI, or Google sign-in will fail after cutover. **Migration Step 2 status:** the `Login with Google` / `Register with Google` buttons correctly initiate the flow against this Next.js endpoint (the sign-in/social response targets `accounts.google.com` with `redirect_uri=http://localhost:3000/api/auth/callback/google`, `response_type=code`, scope `email profile openid`), but Google currently returns `redirect_uri_mismatch` because that exact callback URL is not yet registered in Google Cloud Console — completing a Google login was therefore **not** verified and must not be claimed until the URI above is registered and retested.
- `CLIENT_URL` (server, optional) — extra trusted origin for Better Auth.

> Migration risks & limitations: (1) Google redirect URI must be updated in Google Cloud Console (see above) — not changed by code; Google currently returns `redirect_uri_mismatch` for the Next.js callback. (2) Both auth servers must keep the same `BETTER_AUTH_SECRET` and database until backend auth is retired in a later step; rotating the secret in one place invalidates sessions issued by the other. (3) Cookie `sameSite`/`secure` attributes intentionally mirror the previous backend (`production`-gated) for parity; review before production deployment behind a same-origin domain. (4) Migration Step 2 verified full login/registration/session/logout/role-guard flows with temporary accounts created through the UI and deleted afterward; pre-existing `ADMIN`/`STORE_MANAGER` accounts were not logged into (no authorized credentials available, and existing data was not modified to obtain one), and a completed Google login remains unverified until the callback URL above is registered.

---

## 7. Home Page (`/`)

The storefront Home Page (`src/app/(site)/page.tsx`) implements the Assignment-10 Home Page requirements: a responsive 3-slide grocery hero slider, dynamic product categories, dynamic featured products, a dynamic Special Offers section, a Why Choose GreenBasket section, and a How It Works workflow section. All catalog content comes from the existing `greenbasket-server` API; no hardcoded or fake categories/products are used.

### Home Page Components

```text
src/
├── constants/hero.ts              # Typed HERO_SLIDES (exactly 3 slides), CTA config, autoplay interval
├── lib/products.ts                # Shared price formatting, active-discount validation/calculation, discount labels
└── components/features/home/
    ├── HeroSection.tsx            # Responsive 3-slide grocery hero slider (autoplay, controls, indicators)
    ├── CategorySection.tsx        # Dynamic category grid, loading/empty/error states, category links to Shop
    ├── FeaturedProductsSection.tsx # Dynamic product grid, View All Products link, loading/empty/error states
    ├── SpecialOffersSection.tsx   # Dynamic discounted-product section (loading/empty/error/retry, green offer panel)
    ├── SpecialOfferProductCard.tsx # Discounted product card (discount badge, prices, unit, availability, Shop Now) + skeleton
    ├── WhyChooseSection.tsx       # Responsive "Why Choose GreenBasket?" four-benefit section
    ├── HowItWorksSection.tsx      # Responsive five-step "How It Works" workflow section
    ├── HomeProductCard.tsx        # Featured product card and loading skeleton (uses shared product helpers)
    ├── HomeSectionState.tsx       # Reusable empty/error state with optional retry action
    └── index.ts                   # Barrel exports for Home Page sections
```

### Home Page Behavior

- **Hero Section (Slider):** A reusable `HeroSection` component renders exactly 3 grocery-themed slides from `HERO_SLIDES` in `src/constants/hero.ts`:
  1. **Fresh Fruits, Fresh Living** — "Enjoy fresh and delicious fruits, carefully selected for your everyday needs."
  2. **Fresh Vegetables for Healthy Meals** — "Discover quality vegetables and bring freshness to your daily meals."
  3. **Everything You Need, All in One Place** — "Find your everyday grocery essentials with a convenient shopping experience."
  Each slide displays its heading (`h2`), short description, an eyebrow label, a grocery illustration background, and a **Shop Now** button linking to `/shop`. A visually hidden `h1` provides the page's single primary heading for the hero.
- **Hero Slider Functionality:**
  - Automatically advances to the next slide every `2000ms` (`HERO_AUTOPLAY_INTERVAL_MS`) using a lightweight React `setTimeout` implementation (no slider dependency added), looping from Slide 3 back to Slide 1. The timeout is cleared on every slide/pause change and when the component unmounts to prevent memory leaks.
  - Provides **Previous slide** and **Next slide** buttons, 3 indicator dots with accessible labels and `aria-current`, and Left/Right Arrow keyboard navigation when the carousel is focused.
  - Pauses automatic sliding while the pointer hovers over the carousel, while keyboard users focus inside it (`:focus-visible`), while the user touches it on touch devices, and when the browser tab is hidden.
  - Respects `prefers-reduced-motion`: disables automatic advancement, removes slide/image/text transitions, and keeps manual controls available.
  - Uses crossfade opacity transitions plus subtle image scale and text slide-in transitions; inactive slides are `aria-hidden`, `inert`, unclickable, and removed from the tab order.
- **Hero Visuals & Responsiveness:** Each slide uses a local grocery illustration in `public/images/hero/` (`fresh-fruits.svg`, `fresh-vegetables.svg`, `daily-essentials.svg`) rendered through `next/image` (`fill`, `unoptimized` for SVG compatibility, `preload` on the first slide, lazy loading for the others) with `sizes="100vw"`. Emerald overlays keep white text readable over the imagery. The carousel has fixed responsive heights (`620px` mobile, `640px` tablet, `680px` laptop/desktop) so transitions do not cause layout shift; content stacks cleanly with controls anchored below the text.
- **Product Categories:** Fetches categories from `GET /api/categories` and displays each category name and image. Category cards link to `/shop?categoryId=<category._id>` for category filtering on the Shop page.
- **Featured Products:** Fetches products from `GET /api/products?limit=8` and displays the product image, product name, store name (`product.store.storeName`, when populated by the API), discounted price when available, regular price (with discount displayed alongside the struck-through regular price), unit, and availability (`In Stock` when `stockQuantity > 0`, otherwise `Out of Stock`). A **View All Products** link points to `/shop`.
- **Special Offers (Discounted Products):**
  - **Data & Filtering:** `SpecialOffersSection` uses the existing `getProducts({ limit: 100 })` service through `useSpecialOfferProducts(100)` to fetch `GET /api/products?limit=100`, then keeps only products with a valid active discount. Shared helper `getProductDiscount()` in `src/lib/products.ts` requires `discountedPrice` to be a finite non-negative number that is strictly lower than `regularPrice`; products missing `discountedPrice`, with equal prices, or with a higher "discounted" price are excluded. No static or fake offers are used.
  - **Special Offer Card (`SpecialOfferProductCard`):** Reuses shadcn/ui `Card`, `Badge`, `buttonVariants`, `next/image`, and the shared product helpers while staying visually distinct. Each card displays the product image (4:3 ratio), product name, optional store name, original price struck through, discounted price emphasized in the primary green, discount badge (`Math.round((savings / regularPrice) * 100)% OFF`, falling back to `Save $amount` if the percentage rounds to 0), savings amount, product unit (`/ unit`), availability (`In Stock` or `Out of Stock`), and a full-width **Shop Now** button linking to the existing `/shop` route. `HomeProductCard` uses the same shared price and discount helpers to avoid duplicated logic.
  - **States:** Loading renders an accessible `role="status"` announcement (`Loading special offers...`) with 4 matching skeleton cards; if no products have valid discounts, `HomeSectionState` shows a meaningful empty state (`No special offers right now`); failed requests render an accessible `role="alert"` error via `HomeSectionState` with a working **Try again** button calling `refetch`.
  - **Design & Responsiveness:** A rounded soft emerald/lime panel distinguishes the section from Featured Products while keeping the green-and-white theme. The card grid uses 1 / 2 / 3 / 4 columns (base / `sm` / `lg` / `xl`) with `auto-rows-fr` so cards keep equal heights, 4:3 image ratios, and consistent CTA placement. Subtle CSS-only hover lift, shadow, image zoom, and CTA arrow motion are disabled under `prefers-reduced-motion`. Framer Motion/Motion is not installed in the project, so no animation dependency was added.
- **Why Choose GreenBasket? (`WhyChooseSection`):** A separate reusable component rendered after Special Offers on `/`. It displays the section heading **Why Choose GreenBasket?** and exactly four benefits in shadcn/ui `Card` components, each with a Lucide icon, benefit title, and description:
  1. **Fresh and Quality Products** (`Leaf`) — Get fresh and quality grocery products.
  2. **Affordable Prices** (`Wallet`) — Shop for everyday groceries at affordable prices.
  3. **Fast Home Delivery** (`Truck`) — Receive your grocery orders at home.
  4. **Secure Payment System** (`ShieldCheck`) — Enjoy a secure payment experience.
  The layout uses a clean responsive grid: 1 column on mobile, 2 columns at `sm`/tablet, and 4 columns at `lg`/laptop and desktop, with `auto-rows-fr` and full-height cards for consistent card sizes. Cards use the existing green-and-white theme tokens with a soft primary icon tile, subtle hover lift/shadow/ring highlight, and reduced-motion support; no extra content, gradients, or animations were added.
- **How It Works (`HowItWorksSection`):** A separate reusable component rendered after Why Choose GreenBasket? on `/`. It displays the heading **How It Works** and renders an ordered five-step workflow in the exact Assignment-10 sequence, each in a shadcn/ui `Card` with a Lucide icon, numbered step label, title, and description:
  1. **Browse Products** (`Search`) — Explore available grocery products.
  2. **Add to Cart** (`ShoppingCart`) — Select products and add them to your cart.
  3. **Checkout** (`ClipboardCheck`) — Provide delivery information and review your order total.
  4. **Make Payment** (`CreditCard`) — Choose Cash on Delivery or pay through the online payment system.
  5. **Get Your Delivery** (`PackageCheck`) — The store manager processes the order and updates its delivery status.
  The step list uses semantic `<ol>`/`<li>` markup. The layout is a single stacked column on mobile, a 2-column grid on tablet (with the fifth card centered at matching width), and a horizontal 5-step row on laptop/desktop with small `ChevronRight` connectors between steps. Cards use `auto-rows-fr` and full-height content for consistent sizes, existing green-and-white tokens, subtle CSS-only hover lift/shadow/ring/icon transitions, and `prefers-reduced-motion` support; no extra steps, gradients, or animations were added.
- **Responsive Layout:** Category grid uses 2 / 3 / 4 / 5 columns (base / `sm` / `lg` / `xl`); product grids use 1 / 2 / 3 / 4 columns (base / `sm` / `lg` / `xl`); the hero uses a single full-bleed slide layout at all breakpoints with taller fixed heights and larger typography from tablet to desktop. Content containers use the shared `max-w-7xl` / `px-4 sm:px-6 lg:px-8` page padding.
- **Component Reuse:** Uses existing shadcn/ui `Button`/`buttonVariants`, `Badge`, and `Card` primitives plus existing brand/navigation constants, Lucide icons, and design tokens. `HomeProductCard`, `SpecialOfferProductCard`, `HomeSectionState`, and `src/lib/products.ts` keep card/state logic reusable across Home Page sections.

### Catalog Data Layer & API Integration

```text
src/
├── types/catalog.ts       # Category, Product, ProductStoreSummary, pagination/list result types
├── lib/products.ts        # formatProductPrice(), getProductDiscount(), formatDiscountLabel() shared product helpers
├── services/catalog.ts    # getCategories(), getProducts({ limit }), CatalogApiError, payload normalization
└── hooks/useCatalog.ts    # useCategories(), useFeaturedProducts(limit), useSpecialOfferProducts(limit) with loading/error/retry state
```

- **Configuration:** `src/services/catalog.ts` reads the API base URL from `NEXT_PUBLIC_API_URL` and uses the same `credentials: "include"`, `cache: "no-store"`, `Accept: application/json`, and error-handling service pattern as the dashboard overview client. No API base URL is hardcoded.
- **Endpoints Used:**
  - `GET ${NEXT_PUBLIC_API_URL}/categories` → expects `{ status, count, data: Category[] }`; each category uses `_id`, `categoryName`, `description`, and `imageUrl`.
  - `GET ${NEXT_PUBLIC_API_URL}/products?limit=8` → expects `{ status, pagination, data: Product[] }`; product list items include product fields plus populated `store` (`storeName`) and `category` metadata from the backend.
  - `GET ${NEXT_PUBLIC_API_URL}/products?limit=100` → same products endpoint used by Special Offers; results are filtered client-side for valid active discounts using `getProductDiscount()`.
- **Discount Calculation:** `src/lib/products.ts` computes `savings = regularPrice - discountedPrice` and `percentage = Math.round((savings / regularPrice) * 100)` only when `discountedPrice` is finite, non-negative, and strictly lower than finite `regularPrice`. The discount badge shows `${percentage}% OFF` (or `Save $amount` when the rounded percentage is 0); cards always show the struck-through original price, discounted price, savings line, and `/ unit`.
- **Error Handling:** Service errors are normalized as `CatalogApiError` codes (`CONFIGURATION`, `NETWORK`, `NOT_FOUND`, `SERVER`, `INVALID_RESPONSE`); backend error messages are surfaced when available, otherwise safe fallback messages are shown.
- **Loading States:** Category, Featured Products, and Special Offers sections announce loading text for assistive technology (`role="status"`) and render responsive skeleton card grids (no fake data) while requests are in flight.
- **Empty States:** When the API returns no categories, no products, or no products with valid active discounts, `HomeSectionState` displays a clear empty-state message instead of an empty grid.
- **Error States:** When a request fails, `HomeSectionState` renders an accessible `role="alert"` notice with the error message and a **Try again** button that re-runs the request (`refetch`).
- **Images:** Remote `imageUrl` values are rendered with `next/image` in `unoptimized` mode so arbitrary admin-provided image hosts work without modifying `next.config.ts`; offer card images keep a consistent 4:3 ratio with hover zoom, and missing image URLs fall back to a neutral placeholder icon.

### Known Implementation Boundary

- Frontend Step 1 implemented the dynamic Categories and Featured Products sections. Frontend Step 1A replaced the single hero with the 3-slide responsive grocery hero slider. Frontend Step 2 added the Special Offers section and shared product pricing/discount helpers. Frontend Step 3 added the reusable `WhyChooseSection` after Special Offers. Frontend Step 4 added the reusable `HowItWorksSection` after Why Choose without changing existing homepage sections, Navbar, Footer, authentication, dashboards, backend files, or dependencies.
- The linked `/shop` route (including `?categoryId=` filtering) and product details are not part of this step and remain for the next frontend step; every Special Offer **Shop Now** button links to `/shop`.

---

## 8. Role-Based Dashboards

Three separate role-based dashboard routes are protected by the authenticated Better Auth session. User roles are read from the backend session (`session.user.role`) only—never from URL parameters or frontend input.

### Routes

```text
src/app/dashboard/
├── layout.tsx             # Shared dashboard shell (session protection + responsive layout)
├── page.tsx               # Detects session role and redirects to the role dashboard
├── admin/
│   ├── page.tsx         # ADMIN dashboard overview
│   ├── categories/page.tsx # ADMIN Category Management (list/create/edit/delete)
│   ├── stores/page.tsx  # ADMIN Store Management (list/create/assign manager)
│   └── store-managers/page.tsx # ADMIN Store Manager Management (list/activate/deactivate)
├── store-manager/
│   ├── page.tsx           # STORE_MANAGER dashboard overview
│   ├── products/
│   │   ├── page.tsx       # STORE_MANAGER My Store (product list/edit/delete)
│   │   └── add/page.tsx   # STORE_MANAGER Add Product page (role-protected by DashboardShell)
│   ├── orders/page.tsx    # STORE_MANAGER Manage Orders (assigned-store orders, details, status updates)
│   └── profile/page.tsx   # STORE_MANAGER Manager Profile (view/update name + photo)
└── customer/page.tsx      # NORMAL_USER dashboard overview
```

### Role Routing & Protection

- `/dashboard` redirects authenticated users: `ADMIN` → `/dashboard/admin`, `STORE_MANAGER` → `/dashboard/store-manager`, `NORMAL_USER` → `/dashboard/customer`.
- Unauthenticated users are redirected to `/login` with a `redirect` parameter for the requested dashboard route.
- Accessing another role's dashboard renders an access-denied state with a link to the user's own dashboard and a logout action.
- Logout uses Better Auth `signOut` and returns the user to `/login`.
- Role helpers live in `src/lib/roles.ts` and login's post-auth redirect uses the same role-to-dashboard mapping.

### Shared Dashboard Components

```text
src/components/dashboard/
├── DashboardShell.tsx      # Client session guard, shell composition, logout handling, toast container
├── DashboardSidebar.tsx    # Desktop sticky sidebar + mobile Sheet navigation drawer
├── DashboardHeader.tsx     # Dashboard top bar with mobile menu trigger, title, user name, role, profile image
├── DashboardProfile.tsx    # User avatar/name/role dropdown with logout
├── DashboardStatCard.tsx   # Responsive statistics card + skeleton loading state
├── DashboardCharts.tsx     # No-dependency bar chart panels prepared for analytics data with empty states
├── DashboardStates.tsx     # API error/unavailable notices and access-denied state
├── AddProductForm.tsx      # Reusable Store Manager Add Product form (fields, validation, category loading, submit states)
├── CategoryFormDialog.tsx  # Admin category create/edit dialog (validation, submission states)
├── DeleteCategoryDialog.tsx # Admin category delete confirmation dialog
├── StoreFormDialog.tsx     # Admin create-store dialog (manager selection, validation, submission states)
├── StoreManagerSelect.tsx  # Shared active-manager `<select>` (assigned-to/inactive annotations) + managers loading/retry hint
├── AssignStoreManagerDialog.tsx # Admin assign/reassign Store Manager dialog
├── EditProductDialog.tsx   # Store Manager edit-product dialog (reuses Add Product validation, PATCH update)
├── DeleteProductDialog.tsx # Store Manager delete-product confirmation dialog
├── DeactivateStoreManagerDialog.tsx # Admin deactivate-confirmation dialog (revokes manager sessions server-side)
├── OrderBadges.tsx         # Shared order/payment status badge components
└── OrderDetailsDialog.tsx  # Store Manager order details dialog (delivery info, items, totals, status actions)
```

### Dashboard Overviews

- **Admin Dashboard (`/dashboard/admin`)**: Statistics for Total Customers, Total Store Managers, Total Stores, Total Products, Total Orders, Pending Orders, Delivered Orders, and Total Revenue. Navigation: Overview, Category Management, Store Management, Manage Store Managers, Manage Transactions, Admin Profile.
- **Store Manager Dashboard (`/dashboard/store-manager`)**: Statistics for Total Products, Available Products, Low Stock Products, Out of Stock Products, Total Orders, Pending Orders, Completed Orders, and Total Sales. Navigation: Overview, My Store, Add Product, Manage Orders, Manager Profile.
- **Customer Dashboard (`/dashboard/customer`)**: Live statistics for Total Orders, Pending Orders, Completed Orders, and Cancelled Orders, plus a Recent Orders table (latest five orders with order number, date, total amount, and status) from `GET /api/dashboard/customer/overview`. Navigation: Overview, My Cart, Checkout, My Orders, Profile Management.

### Store Manager Add Product (`/dashboard/store-manager/products/add`)

- **Route & access:** `src/app/dashboard/store-manager/products/add/page.tsx` renders the heading and the reusable client form `src/components/dashboard/AddProductForm.tsx`. The route lives under `/dashboard/store-manager/*`, so the existing `DashboardShell` role guard applies: only authenticated `STORE_MANAGER` sessions can view it (unauthenticated users redirect to `/login?redirect=…`; other roles see Access Denied). The Store Manager sidebar **Add Product** link (`src/constants/dashboard.ts`) points to this route.
- **Form fields (backend `POST /api/products` schema, no `storeId`):** Product Image URL (`imageUrl`, direct http(s) URL), Product Name (`productName`), Category (`categoryId`, native `<select>` populated from `GET /api/categories` via the existing `useCategories()`/`getCategories()` service — never hardcoded), Description (`description` textarea), Regular Price (`regularPrice`), optional Discount Price (`discountedPrice`, omitted from the payload when blank), Unit (`unit`, free text per backend schema, e.g. `kg`/`piece`/`liter`), and Stock Quantity (`stockQuantity`). Labels, placeholders, required markers, `aria-invalid`/`aria-describedby`, and field-level error/hint text follow the existing auth-form patterns; inputs reuse shadcn/ui `Input`/`Button`/`Card`/`Label` (native styled `<select>`/`<textarea>` are used because no shadcn Select/Textarea primitive is installed).
- **Validation (`validateAddProductForm`, mirrors backend rules):** all fields required except discount; image URL must be a valid http(s) URL (≤2048 chars); product name ≤150, description ≤5000, unit ≤50 chars; category must be selected and present in the loaded category list; regular price must be a finite number `> 0`; discount price, when provided, must be `> 0` and strictly lower than regular price; stock quantity must be a non-negative integer. Errors render under each field, editing a field clears its error, the first invalid field receives focus, and duplicate submissions are prevented (`isSubmitting` disables the form and submit; submit shows `Adding Product…`).
- **Backend integration & store security:** `createProduct()` in `src/services/catalog.ts` posts JSON to `POST ${NEXT_PUBLIC_API_URL}/products` with `credentials: "include"` using the existing `CatalogApiError` normalization (extended with `UNAUTHORIZED`/`FORBIDDEN` codes; backend `message` is surfaced). The payload type `CreateProductInput` (`src/types/catalog.ts`) deliberately has **no `storeId`**: the Express backend resolves the Store Manager's assigned store from the authenticated session (`resolveAssignedStore`) and rejects any mismatched store, so the frontend can never create a product for another store.
- **States:** Categories loading disables the select (`Loading categories…`) and submit; categories failure shows `DashboardApiNotice` with the API message and a working **Retry** (`refetch`) and disables submit; an empty category list shows an explanatory hint. Submission failures keep the entered values and show the backend/toast error (e.g. no assigned store, expired session). On success the form shows `Product created successfully.` and navigates to the existing Store Manager dashboard (`/dashboard/store-manager`) because no product-management/list page exists yet — no unrelated page was created and no fake success is shown.
- **Verification note:** Live verification used temporary fixtures (one category and one store assigned to a temporary Store Manager, created only for the test and deleted afterward, together with the created product and test users) because the development database currently has no categories/stores; final database counts were restored after cleanup.

### Admin Category Management (`/dashboard/admin/categories`)

- **Route & access:** `src/app/dashboard/admin/categories/page.tsx` sits under `/dashboard/admin/*`, so the existing `DashboardShell` guard restricts it to authenticated `ADMIN` sessions (unauthenticated users redirect to login; other roles see Access Denied). The Admin sidebar **Category Management** link (`src/constants/dashboard.ts`, `Tags` icon) points to this route.
- **Category list:** Categories are loaded dynamically with the existing `useCategories()`/`getCategories()` service (`GET /api/categories`, sorted by name server-side) — no hardcoded or fake categories. Each row shows the category image (`next/image`, `unoptimized`, with an icon placeholder when missing), `categoryName`, and `description`, plus **Edit** and **Delete** actions. Loading renders a `role="status"` announcement with skeleton rows; failures render `DashboardApiNotice` with the API message and a working **Retry**; an empty result renders a `No categories yet` empty state with an Add Category action. After every successful mutation the list refreshes via the hook's `refetch`.
- **Create/Edit (`CategoryFormDialog`, Base UI `Dialog` via new `src/components/ui/dialog.tsx`):** Fields are Category Name (`categoryName`, required, ≤100 chars), Description (`description`, required, ≤2000), and Image URL (`imageUrl`, required valid http(s) URL, ≤2048) — mirroring the backend `category.validation.ts` limits. Validation messages render under each field, the dialog cannot be dismissed while saving, duplicate submissions are prevented, and backend errors (duplicate name `409`, validation `400`, session/permission `401`/`403`) are shown as toasts with the dialog kept open. Create uses `POST /api/categories`; edit uses `PATCH /api/categories/:id` with all three fields.
- **Delete (`DeleteCategoryDialog`):** Confirmation dialog naming the category, with Cancel/Delete actions and a pending state. Deletion calls `DELETE /api/categories/:id`; the backend rejects categories referenced by products with `409` (`Category cannot be deleted because it is referenced by existing products.`), which is surfaced as an error toast while the dialog stays open.
- **API integration (`src/services/catalog.ts`):** `createCategory()`, `updateCategory()`, and `deleteCategory()` reuse the existing catalog request/error normalization with `credentials: "include"`; request/response types `CreateCategoryInput`/`UpdateCategoryInput` live in `src/types/catalog.ts` alongside the existing `Category` type. No backend code, schema, or duplicate service was added.
- **Verification note:** The development database starts with no categories, and no authorized ADMIN credentials were available, so live verification used a temporary ADMIN fixture account (registered normally, promoted only as a disposable fixture, deleted afterward with all test data) to exercise create/edit/duplicate/delete flows in the UI; the created category was also confirmed selectable on the Store Manager Add Product page before cleanup restored all counts.

### Admin Store Management (`/dashboard/admin/stores`)

- **Route & access:** `src/app/dashboard/admin/stores/page.tsx` sits under `/dashboard/admin/*`, so the existing `DashboardShell` guard restricts it to authenticated `ADMIN` sessions (unauthenticated users redirect to login; `NORMAL_USER`/`STORE_MANAGER` see Access Denied). The Admin sidebar **Store Management** link (`src/constants/dashboard.ts`, `Store` icon) points to this route.
- **Store list:** Stores load dynamically via `useStores()` → `GET /api/stores?page=1&limit=100` (ADMIN-only). Each card shows store name, `Active`/`Inactive` badge, address, contact number, optional email, the assigned manager's name/email (or `Unassigned`/`Inactive` markers), and an **Assign Manager**/**Reassign Manager** action. Loading renders a `role="status"` announcement with skeleton cards; failures render `DashboardApiNotice` with Retry; an empty result renders a `No stores yet` empty state. Manager options and store rows refresh after successful create/assign operations.
- **Create Store (`StoreFormDialog`):** Fields mirror the backend `POST /api/stores` schema exactly — Store Name (required, ≤150), Description (required, ≤2000), Address (required, ≤500), Contact Number (required, backend phone pattern, 5–30 chars), Email (optional, valid address, ≤254), and Store Manager (required selection). Field validation mirrors backend messages; the dialog cannot be dismissed while saving and duplicate submissions are prevented; backend errors (validation `400`, unknown/inactive/wrong-role manager `400`/`404`, permission `401`/`403`) surface as toasts with the dialog kept open. On success: `Store created successfully.` toast, dialog closes, list refreshes.
- **Assign / Reassign Store Manager (`AssignStoreManagerDialog`):** Managers are loaded dynamically from `GET /api/admin/store-managers?page=1&limit=100` (ADMIN-only) as `name (email)` options; inactive managers are disabled (backend would reject them), and managers already assigned to another store are annotated `— assigned to <store>` (the backend performs no uniqueness check, so the frontend annotates rather than inventing a restriction; product creation resolves an assigned store by earliest `_id`). Assignment submits `PATCH /api/stores/:id` with `{ storeManagerId }`; reassignment is supported by the backend and also re-points the store's existing products to the new manager. The dialog shows the current manager, requires a valid selection, disables submit while managers load/fail (with an inline Retry), prevents duplicate submissions, and toasts `Store manager assigned successfully.` on success before refreshing the list.
- **API integration (`src/services/catalog.ts` + `src/types/catalog.ts`):** `getStores()`, `getStoreManagers()`, `createStore()`, and `assignStoreManager()` reuse the existing catalog request/error normalization with `credentials: "include"`; types `Store`, `StoreManagerProfile`, and `CreateStoreInput` sit alongside the existing catalog types. Hooks `useStores()`/`useStoreManagers()` reuse the catalog resource pattern. No backend code, schema, or duplicate service was added; store edit/delete and manager activation/deactivation UIs are out of scope for this feature.
- **Verification note:** The development database starts with no stores (and categories), and no authorized ADMIN credentials were available, so live verification used disposable fixture accounts (temporary ADMIN/STORE_MANAGER/NORMAL_USER users plus one seeded category for Add Product checks) created only for the test and deleted afterward; all counts were restored and no existing user/business records were modified.

### Store Manager My Store (`/dashboard/store-manager/products`)

- **Route & access:** `src/app/dashboard/store-manager/products/page.tsx` sits under `/dashboard/store-manager/*`, so the existing `DashboardShell` guard restricts it to authenticated `STORE_MANAGER` sessions. The sidebar **My Store** link (`src/constants/dashboard.ts`) now points to this route, and the Add Product success redirect goes here. The page shows only products belonging to the signed-in manager's assigned store: it loads the complete catalog by walking the backend's supported server-side pagination (`getAllProducts()` requests `GET /api/products?page&limit=100` until `pagination.totalPages` is exhausted — auditing found no Store-Manager-scoped list endpoint and no legitimate way for the frontend to know the assigned `storeId`, so no endpoint was invented and no first-page-only truncation remains), then scopes rows by the backend-populated `storeManagerId` matching the Better Auth session user ID — display scoping only; the backend remains the security boundary for writes (see below).
- **Product list:** Each row shows the product image (icon placeholder when missing), product name, populated category name, unit, discounted price (with struck-through regular price and savings when a valid discount exists, via shared `src/lib/products.ts` helpers), stock quantity, and an `In Stock`/`Out of Stock` badge, plus **Edit** and **Delete** actions. Loading renders a `role="status"` announcement with skeleton rows; failures render `DashboardApiNotice` with Retry; an empty result renders a `No products yet` empty state with an Add Product action.
- **Edit (`EditProductDialog`):** Reuses the Add Product validator (`validateAddProductForm`) and field patterns in a dialog, prefilled from the selected product (image URL, dynamic category select from `GET /api/categories`, name, description, regular/discount prices, unit, stock). Saving calls `PATCH /api/products/:id` via `updateProduct()` with all editable fields except that a blank discount is omitted — the backend PATCH cannot unset an existing discount, so clearing the field keeps the current discount (hint text says so). No `storeId` is ever sent. Success toasts `Product updated successfully.`, closes the dialog, and refreshes the list; failures toast the backend message (including the backend's `403` ownership rejection) and keep entered values.
- **Delete (`DeleteProductDialog`):** Confirmation dialog naming the product; deletion calls `DELETE /api/products/:id` via `deleteProduct()`. Success toasts `Product deleted successfully.` and refreshes; failures (including backend `403` for another store's product) toast the backend message.
- **Ownership & security:** The frontend never supplies a `storeId` for listing, editing, or deleting. The backend product controller resolves the manager's assigned store from the session and rejects cross-store updates/deletes with `403`; the list scope (`storeManagerId` === session user) is a display filter over the public catalog payload, not a security boundary. Service additions live in `src/services/catalog.ts` (`getAllProducts()` pagination walk, `updateProduct`, `deleteProduct`, product normalization now including `storeManagerId` and populated `category`); hook `useAllProducts()` reuses the catalog resource pattern. Backend limitation: `GET /api/products` supports `page`/`limit` (max 100) plus `storeId`/`categoryId` filters, but there is no manager-scoped endpoint, so completeness relies on walking all pages rather than a server-side store filter.
- **Verification note:** Live verification used disposable fixtures (two Store Managers each with an assigned store, one seeded category, and probe products created through the real Add Product API), exercising list isolation, edit, delete-cancel/confirm, and a direct cross-store PATCH denial; all fixture records were deleted afterward and counts restored. A later audit re-verified the page end-to-end (listing isolation both ways, edit/delete persistence across reload, cross-store PATCH/DELETE `403`s, empty/error/retry states, responsive layouts) and added the all-pages catalog walk described above — proven with a mocked two-page catalog where the manager's page-2 product appears and another store's page-1 product stays hidden.

### Store Manager Profile (`/dashboard/store-manager/profile`)

- **Route & access:** `src/app/dashboard/store-manager/profile/page.tsx` sits under `/dashboard/store-manager/*`, so the existing `DashboardShell` guard restricts it to authenticated `STORE_MANAGER` sessions (unauthenticated users redirect to login; `NORMAL_USER`/`ADMIN` see Access Denied). The sidebar **Manager Profile** link (`src/constants/dashboard.ts`) now points to this route.
- **Displayed information (all from the Better Auth session):** A summary card shows the profile photo (`NavbarAvatar` with initials fallback), full name, email address, an `Store Manager` role badge, and the account-status badge (`Active`/`Inactive` from the session `isActive` field when present). No static or fake profile data is used; while the session loads, a skeleton card renders (the shell also gates on session pending), and a session load failure renders `DashboardApiNotice` with Retry (`refetch`).
- **Editable fields & update mechanism:** The form is prefilled from the session and allows updating **Full Name** (required, ≤100 chars) and **Profile Photo URL** (optional, valid http(s) URL ≤2048 chars when provided; blank clears the photo). Submission uses the existing Better Auth client `updateUser({ name, image })` (`POST /api/auth/update-user` on the frontend-hosted auth server, exported from `src/lib/auth-client.ts`) — no custom endpoint, token, or frontend-supplied user ID is involved, so only the signed-in user's own profile can change. After a successful update the session is refetched (`refetchSession()`), so the dashboard header/sidebar/summary update immediately; a success toast confirms, failures toast the backend message, and the submit button is disabled (`Saving Changes…`) while saving to prevent duplicates. Field errors render inline and editing a field clears its error.
- **Protected fields:** Email is rendered read-only/disabled with a hint, and role/account status are display-only badges — they have no inputs. Server-side, the auth configuration rejects role changes in user updates (`databaseHooks.user.update` in `src/lib/auth.ts`) and role input is restricted to the public registration roles, so protected fields cannot be changed through this form (verified by a direct API attempt that left the role unchanged).
- **Verification note:** Live verification used a disposable STORE_MANAGER fixture (registered through the real Register API with a known initial name/photo, deleted afterward) exercising display, validation, name/photo updates with reload persistence, a role-change denial probe, wrong-role/unauthenticated access, and responsive layouts; error handling was additionally exercised by forcing update failures.

### Admin Store Manager Management (`/dashboard/admin/store-managers`)

- **Route & access:** `src/app/dashboard/admin/store-managers/page.tsx` sits under `/dashboard/admin/*`, so the existing `DashboardShell` guard restricts it to authenticated `ADMIN` sessions (unauthenticated users redirect to login; `NORMAL_USER`/`STORE_MANAGER` see Access Denied). The sidebar **Manage Store Managers** link (`src/constants/dashboard.ts`) now points to this route instead of the overview hash.
- **Manager list:** Accounts load dynamically via `useStoreManagers()` → `GET /api/admin/store-managers?page=1&limit=100` (ADMIN-only). Each row shows the manager avatar (`NavbarAvatar`, image with initials fallback), name, email, `Active`/`Inactive` badge, and assigned store name(s) derived from the existing `useStores()` list (or `Not assigned to a store`). Loading renders a `role="status"` announcement with skeleton rows; failures render `DashboardApiNotice` with Retry; an empty result renders a `No store managers yet` empty state.
- **Activate/Deactivate:** Inactive accounts show an **Activate** button (immediate `PATCH /api/admin/store-managers/:id/activate`); active accounts show **Deactivate**, which opens `DeactivateStoreManagerDialog` explaining that sign-in will be blocked and existing sessions revoked (`PATCH /api/admin/store-managers/:id/deactivate`). Both calls send an empty JSON body exactly as the backend requires (`assertEmptyRequestBody`), with `credentials: "include"`, via `activateStoreManager()`/`deactivateStoreManager()` in `src/services/catalog.ts` (types reuse `StoreManagerProfile`). Actions are disabled while one is processing (pending spinner on the activating row; the dialog cannot be dismissed mid-deactivation), success toasts the backend outcome, failures toast the backend message, and the list refreshes via `refetch` — status changes persist server-side (verified across reload, including that a deactivated manager can no longer sign in until reactivated).
- **Scope note:** This page manages account activation only; create-store/assignment remains on the Store Management page, and manager registration/role selection remains on the public Register page. No backend code or schema was changed.
- **Verification note:** Live verification used disposable fixture accounts (temporary ADMIN plus active/inactive STORE_MANAGERs and a NORMAL_USER, all deleted afterward) because no authorized ADMIN credentials were available; pre-existing manager accounts in the list were never activated/deactivated.

### Store Manager Manage Orders (`/dashboard/store-manager/orders`)

- **Route & access:** `src/app/dashboard/store-manager/orders/page.tsx` sits under `/dashboard/store-manager/*`, so the existing `DashboardShell` guard restricts it to authenticated `STORE_MANAGER` sessions. The sidebar **Manage Orders** link now points to this route. The backend additionally scopes every order operation to the manager's assigned store resolved server-side from the session — the frontend never sends a `storeId`.
- **Backend APIs used (exact contract):** `GET /api/store-manager/orders?page&limit` (defaults page 1, limit 10; max 100) returns `{ status, pagination: {total,page,limit,totalPages}, data: Order[] }` newest-first for the assigned store only; `GET /api/store-manager/orders/:id` returns one assigned-store order (`403` for another store's order, `404` when missing); `PATCH /api/store-manager/orders/:id/status` with body `{ "orderStatus": "<STATUS>" }` returns the updated order (`200`). Order payloads include `orderNumber`, `deliveryInfo {customerName, contactNumber, address}`, `items[] {productId, name, imageUrl, price, unit, quantity}`, `subtotal`, `discount`, `deliveryCharge`, `totalPayable`, `paymentMethod` (`CASH_ON_DELIVERY`/`ONLINE_PAYMENT`), `paymentStatus` (`PENDING`/`PAID`/`FAILED`/`REFUNDED`), `orderStatus`, and timestamps. Frontend integration lives in `src/services/catalog.ts` (`getStoreManagerOrders`, `getStoreManagerOrder`, `updateStoreManagerOrderStatus`), types in `src/types/catalog.ts` (`Order`, `OrderItem`, `OrderStatus`, `PaymentStatus`, `PaymentMethod`, `OrderListResult`), hook `useStoreManagerOrders(page, limit)` in `src/hooks/useCatalog.ts`, and transition/label helpers in `src/lib/orders.ts`.
- **Order list:** Each card shows order number, order date, customer name/contact, ordered products with quantities and units, total payable, payment method, payment-status badge, order-status badge, and an **Order Details** action. Pagination uses the backend response (`Page X of Y · N orders` with Previous/Next). Loading renders a `role="status"` announcement with skeleton cards; failures render `DashboardApiNotice` with Retry; an empty result renders a `No orders yet` empty state. Badges are shared components in `src/components/dashboard/OrderBadges.tsx`.
- **Order details & status updates (`OrderDetailsDialog`):** Opening an order fetches `GET /api/store-manager/orders/:id` and shows delivery information, product snapshots with unit prices/quantities/line totals, subtotal/discount/delivery charge/total payable, payment method/status, current order status, and status-update actions. Only backend-supported transitions are offered (`src/lib/orders.ts` mirrors the backend map): `PENDING → CONFIRMED | CANCELLED`, `CONFIRMED → PROCESSING | CANCELLED`, `PROCESSING → SHIPPED | CANCELLED`, `SHIPPED → DELIVERED`; `DELIVERED`/`CANCELLED` are terminal and show no actions. Updates call the PATCH endpoint with submit-in-progress disabling (dialog cannot close mid-update), toast success/failure with the backend message (including `409` invalid-transition and cross-store `403` errors), then refresh both the dialog (from the PATCH response) and the list. Payment status is display-only — the backend owns payment-status changes and stock restoration on cancellation.
- **Verification note:** Live verification used disposable fixtures (two assigned Store Managers, a customer creating real orders through the cart/checkout APIs plus seeded filler orders for pagination) exercising every supported transition, an invalid-transition denial, assigned-store isolation, details loading, pagination, and empty/error states; all fixture records were deleted afterward and counts restored. (This section supersedes the earlier blocked investigation: the backend order APIs `POST /api/orders`, `GET /api/store-manager/orders(:/ :id)`, and status PATCH now exist.)

### Customer My Cart (`/dashboard/customer/cart`)

- **Route & access:** `src/app/dashboard/customer/cart/page.tsx` sits under `/dashboard/customer/*`, so the existing `DashboardShell` role guard restricts it to authenticated `NORMAL_USER` sessions (unauthenticated users redirect to `/login?redirect=…`; `STORE_MANAGER`/`ADMIN` see Access Denied). The customer sidebar **My Cart** link (`src/constants/dashboard.ts`) now points to this route. The backend cart routes independently require `requireAuth` + `requireRoles("NORMAL_USER")` (`401` unauthenticated, `403` for other roles) and scope carts to the session customer — the frontend never sends a customer ID.
- **Backend APIs used (exact contract):** `GET /api/cart` returns `{ status, data: { _id, customerId, items: [{ productId, productName, imageUrl, storeId, storeName, unitPrice, unit, quantity, stockQuantity, subtotal }], totalQuantity, subtotal, createdAt, updatedAt } }` (`_id` is `null` before the first item is added; products/stores are resolved server-side and deleted/inactive-store items are omitted); `PATCH /api/cart/items/:productId` with body `{ "quantity": <positive integer> }` updates quantity (the backend validates stock and returns the updated cart); `DELETE /api/cart/items/:productId` removes the item and returns the updated cart. Frontend integration lives in `src/services/catalog.ts` (`getCart`, `updateCartItem`, `removeCartItem` reuse `requestCatalog`/`CatalogApiError` with `credentials: "include"` and strict payload validation raising `INVALID_RESPONSE` on malformed data), types `Cart`/`CartItem` in `src/types/catalog.ts`, and `useCart()` in `src/hooks/useCatalog.ts` (existing catalog-resource loading/error/retry pattern; its data setter replaces the cart from each mutation response so subtotals and totals update immediately).
- **Cart items:** Each card shows the product image (`next/image`, `unoptimized`, with an `ImageOff` fallback when the URL is blank or fails to load), product name, store name, unit price (with unit when present), quantity stepper (**Decrease** / **Increase** buttons with accessible labels and a live quantity value), line subtotal, and **Remove** (`Trash2`). Decrease is disabled at quantity `1` (the frontend never sends a quantity below 1), Increase is disabled when quantity reaches the backend `stockQuantity`, and out-of-stock/over-stock rows show an explanatory stock hint. While a mutation is in flight, the affected row gets `aria-busy`, its action shows a `Loader2` spinner (`Removing…` on the Remove button), and all cart mutation buttons are disabled to prevent duplicate/conflicting requests; failures toast the normalized backend error message and leave the displayed cart unchanged.
- **Summary & checkout placeholder:** The summary card shows Total Quantity (`N item(s)`) and Total Price from the backend's `totalQuantity`/`subtotal`, which are replaced after every successful PATCH/DELETE. **Proceed to Checkout** links to the existing customer checkout placeholder (`/dashboard/customer#checkout`, matching the sidebar Checkout link because no Checkout/Payment feature exists yet); no checkout page or payment logic was implemented.
- **States:** Loading renders `role="status"` "Loading cart…" text plus item/summary skeletons; an empty cart renders a "Your cart is empty" card with a Continue Shopping link to `/`; failures (`401`/`403`/`404`/`500`/network/invalid payload) render `DashboardApiNotice` with the normalized message (unavailable variant for `404`) and a working **Retry** that refetches and restores the skeleton; mutation feedback uses Sonner toasts (including `<product> removed from your cart.` on successful removal).
- **Verification note:** Live browser verification used disposable `NORMAL_USER`, `STORE_MANAGER`, and `ADMIN` fixtures plus a disposable store/products/cart (all deleted afterward; database counts restored to baseline). The fixture cart rendered three items with discounted unit price, store name, `$20.00` / `$3.25` / `$5.00` line subtotals, `4 items`, and `$28.25`; a broken image URL fell back to `ImageOff` while the other two images rendered. Increase sent `PATCH { quantity }` and updated to `2`/`$31.50`, repeated increase stopped at stock `3` (Increase disabled, `Max stock reached`, `6 items`/`$34.75`), decrease worked and stopped at quantity `1` (Decrease disabled), state persisted across reload, delayed PATCH/DELETE showed row `aria-busy`/spinner and disabled controls, removal persisted across reload and removing all items reached the empty state (API returned `items: []`, `totalQuantity: 0`, `subtotal: 0`), and the empty fixture customer rendered the empty state. Delayed GET showed skeletons/status text; mocked `500` showed the error notice with Retry and Retry recovered live data; `STORE_MANAGER`/`ADMIN` visiting the route saw Access Denied and their cart API requests returned `403`, unauthenticated API access returned `401`, and the unauthenticated route redirected to `/login?redirect=%2Fdashboard%2Fcustomer%2Fcart`. Responsive checks at 390/768/1024/1440 showed no horizontal overflow (summary stacks below items below the `xl` breakpoint and sits alongside from `xl`).

### Dashboard Layout Spacing

- Because dashboard routes do not render the main website Navbar, `DashboardHeader` and the desktop `DashboardSidebar` stick to the top of the viewport (`top-0`) and the sidebar spans `h-screen`. This removes the leftover `top-16` / `100vh - 4rem` Navbar offset so dashboard content begins directly below the Dashboard Header on all three dashboards without altering the header, sidebar, or content padding.

### Dashboard Overview API Integration

- `src/services/dashboard.ts` provides separate backend overview service functions:
  - `getAdminDashboardOverview()` → `GET ${NEXT_PUBLIC_API_URL}/dashboard/admin/overview`
  - `getStoreManagerDashboardOverview()` → `GET ${NEXT_PUBLIC_API_URL}/dashboard/store-manager/overview`
  - `getCustomerDashboardOverview()` → `GET ${NEXT_PUBLIC_API_URL}/dashboard/customer/overview`
- Requests use `credentials: "include"` (the Better Auth session cookie is forwarded to the Express API, which re-verifies it through the frontend-hosted auth server), `cache: "no-store"`, and normalize either a direct overview object or a `{ status, data }` wrapper.
- **Store Manager overview contract:** the Express endpoint returns `{ "status": "success", "data": { totalProducts, availableProducts, lowStockProducts, outOfStockProducts, totalOrders, pendingOrders, completedOrders, totalSales } }` with all eight values as finite numbers, scoped server-side to the authenticated manager's assigned store. `StoreManagerDashboardOverview` in `src/types/dashboard.ts` now types all eight fields as required `number`s, and `parseStoreManagerOverview()` in `src/services/dashboard.ts` validates every field before the page receives it. An incomplete or non-numeric response raises a `DashboardOverviewError` with code `INVALID_RESPONSE`, so a successful response can never render a `—` placeholder.
- **Store Manager page states (`src/app/dashboard/store-manager/page.tsx`):** loading renders eight `DashboardStatCardSkeleton` cards; success renders the eight live `DashboardStatCard` values (numeric `0` is formatted as `0`, and `totalSales` uses currency formatting such as `$0.00`); any failure (network, `401`/`403`, `404`, `500`, invalid payload) renders `DashboardApiNotice` with a meaningful message and a working **Retry** button, and the stat-card grid is not rendered in the error state so no `—` placeholders or fake values are shown. The previous "Store manager overview data is not available yet" message is no longer used for this page. Retry re-runs the request and restores the skeleton/loading state.
- **Customer overview contract:** the Express endpoint returns `{ "status": "success", "data": { totalOrders, pendingOrders, completedOrders, cancelledOrders, recentOrdersCount, recentOrders: [{ id, orderNumber, status, total, createdAt }] } }`, scoped server-side to the authenticated customer's orders and ordered newest-first. All four statistic fields are finite numbers. `CustomerDashboardOverview` and `RecentCustomerOrder` in `src/types/dashboard.ts` type every consumed field as required (`number` / `string`), and `parseCustomerOverview()` in `src/services/dashboard.ts` validates the four numeric statistics, the `recentOrders` array, and each order's `id`, `orderNumber`, `status`, finite `total`, and `createdAt` string. Invalid payloads raise `DashboardOverviewError` with code `INVALID_RESPONSE`. The latest five orders are enforced by the backend and by a defensive `.slice(0, 5)` in the parser; the backend's extra `recentOrdersCount` is not required by the frontend.
- **Customer page states (`src/app/dashboard/customer/page.tsx`):** loading renders four `DashboardStatCardSkeleton` cards, five table-row skeleton bars, and chart skeletons; success renders four live `DashboardStatCard` values (numeric `0` displays as `0`) and the Recent Orders table with order number, formatted order date, `$`-formatted total amount, and status badge; a customer with no orders displays all four statistics as `0` and the "No recent orders to display yet" empty state; any failure (network, `401`/`403`, `404`, `500`, invalid payload) hides the statistics and table and renders `DashboardApiNotice` with the error/invalid/unavailable message and a working **Retry** action. Retry re-runs the request and restores the skeleton/loading state.
- No hardcoded or mock statistics are used. Chart panels remain prepared components with empty states until the backend supplies chart series data.
- `src/hooks/useDashboardOverview.ts` handles loading, success, retry, API error, and endpoint-unavailable states; navigation configs live in `src/constants/dashboard.ts`.
- The Admin overview page still uses the same prepared service pattern; its backend endpoint remains to be implemented.
- **Verification note (Store Manager integration):** live testing used disposable Store Manager fixtures only (deleted afterward; no existing users or business records were modified). A fixture manager assigned to a store with three products (stock 50/5/0) and three orders plus decoy product/order rows in another store received exactly `totalProducts 3, availableProducts 2, lowStockProducts 1, outOfStockProducts 1, totalOrders 3, pendingOrders 2, completedOrders 1, totalSales 300.75`; the UI matched the API, showed no `—`, and stayed correct after a full reload. A second fixture manager with a single product and no orders received `totalProducts: 1` with numeric `0` for the other inventory/order counts and `$0.00` for Total Sales. An all-zero mocked success response rendered `0`/`$0.00` with no `—`. Loading rendered eight skeleton cards (verified with a delayed response). Forced `500`, `404`, and incomplete-payload responses each showed the error notice with Retry, and Retry recovered to live data once the failure was removed. Responsive checks at 390/768/1024/1440 showed all eight cards with no horizontal overflow. Backend authorization checks returned `401` unauthenticated, `403` for `NORMAL_USER` and `ADMIN`, and each manager fixture saw only its own assigned store's data. The pre-existing Store Manager account was inspected read-only (assigned store with one product, stock 694, so `totalProducts: 1` is expected), but its credentials were not available for an authenticated live session; existing account/business data was not modified.
- **Verification note (Customer integration):** live testing used disposable `NORMAL_USER` customers plus disposable `STORE_MANAGER` and `ADMIN` accounts (deleted afterward; no existing accounts or records modified). A fixture customer with six orders (two `PENDING`, two `DELIVERED`, one `CANCELLED`, one `CONFIRMED`, newest first) received `totalOrders: 6, pendingOrders: 2, completedOrders: 2, cancelledOrders: 1` and the latest five orders (`PENDING`, `DELIVERED`, `CANCELLED`, `PENDING`, `DELIVERED`); the four UI cards and table rows matched the API, including order number, date, formatted total, and status badge, and stayed identical after a full reload. A fixture customer with no orders received all-zero statistics; the UI displayed `0` for all four cards and the Recent Orders empty state, with no `—`. A delayed mocked response rendered skeleton cards/rows with no cards or table; mocked `500` and invalid-order responses showed the error notice with Retry while hiding cards/table, and Retry recovered to live data once the mock was removed. Role checks: `NORMAL_USER` can access `/dashboard/customer` and the endpoint returns `200`; the `STORE_MANAGER` and `ADMIN` fixtures were redirected to their own dashboards at login, visiting `/dashboard/customer` displayed Access Denied, and their API requests returned `403`; unauthenticated API requests returned `401` and the route redirected to `/login?redirect=%2Fdashboard%2Fcustomer`. Responsive checks at 390/768/1024/1440 showed all cards and table rows with no document-level horizontal overflow (the table scrolls inside its card on mobile).

---

## 9. Future Development Phases

- **Phase 1 — Core Foundation & Layout**: Shared API client (`src/lib/`), auth/cart providers (`src/providers/`), shared shell components (`Navbar`, `Footer`), and UI primitives in `src/components/ui/`.
- **Phase 2 — Authentication & User Accounts**: Login and registration client functionality, validation, Better Auth client integration, Google OAuth triggers, and the frontend-hosted Better Auth server (`/api/auth/[...all]`, MongoDB adapter, role restrictions) are implemented; Migration Step 2 verified email/password login, registration, session persistence, logout, and role guards with temporary accounts (removed afterward). The previous Express backend auth remains available unchanged until migration is fully verified; ADMIN real-account login testing and the Google redirect-URI registration remain.
- **Phase 3 — Catalog & Storefront**: Home Page 3-slide hero slider, dynamic categories, featured products, Special Offers, Why Choose GreenBasket, and How It Works are implemented. Product listing, search, filtering, and product detail views remain.
- **Phase 4 — Cart, Checkout & Orders**: Backend cart and order APIs (including assigned-store Store Manager order list/detail/status endpoints) exist; the Customer My Cart page (`/dashboard/customer/cart`) and the Store Manager Manage Orders page are implemented. Customer checkout/payment and order-history frontends remain.
- **Phase 5 — Role-Based Dashboards & Polish**: Role-based dashboard routing, shared responsive dashboard layout, overview summary cards, loading/error/empty states, and analytics chart preparation are implemented. The Store Manager and Customer overviews are connected to live backend APIs; the Admin overview endpoint and secondary dashboard features remain.

---

## 10. Assignment-10 Requirements Checklist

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
- [x] Responsive `/login` and `/register` pages implemented
- [x] Better Auth client configured in `src/lib/auth-client.ts` with `NEXT_PUBLIC_AUTH_BASE_URL`
- [x] Login form validation, loading state, notifications, role/redirect routing, and Google sign-in trigger implemented
- [x] Registration form validation, inline errors, loading state, notifications, `/login` redirect, and Google sign-in trigger implemented
- [x] Role-based dashboard routes created (`/dashboard`, `/dashboard/admin`, `/dashboard/store-manager`, `/dashboard/customer`)
- [x] `ADMIN`, `STORE_MANAGER`, and `NORMAL_USER` login redirects mapped to their dashboards
- [x] Shared responsive dashboard layout, sidebar, header, profile dropdown, and Better Auth logout implemented
- [x] Session protection, unauthenticated redirect to `/login`, and cross-role access denial implemented
- [x] Admin, Store Manager, and Customer overview statistics cards and role-specific navigation implemented
- [x] Dashboard overview API service functions, loading skeletons, empty/unavailable states, API error states with retry, and prepared chart components implemented
- [x] Navbar integrated with Better Auth session state: reactive guest/authenticated views, role-based Dashboard links on desktop and mobile, profile dropdown with image/name/role/Dashboard/Logout, session loading skeletons, and Better Auth logout
- [x] Main website Navbar moved to the `src/app/(site)` route-group layout so it renders on Home, Login, Register, and other storefront pages but not on any dashboard route
- [x] Removed the leftover 4rem sticky-header offset on dashboard routes so the Dashboard Header, Sidebar, and content align to the top consistently across Admin, Store Manager, and Customer dashboards
- [x] Home Page Hero Section rebuilt as a responsive 3-slide grocery slider (`HERO_SLIDES` in `src/constants/hero.ts`) with exact headings/descriptions, local `next/image` grocery visuals, and Shop Now links to `/shop`
- [x] Hero slider supports autoplay (`2000ms`, looping Slide 3 → Slide 1), previous/next controls, 3 indicator dots, keyboard arrow navigation, hover/focus/touch/tab-visibility pause, reduced-motion handling, smooth transitions, timer cleanup on unmount, and fixed responsive heights with no layout shift
- [x] Home Page Product Categories fetched from `GET /api/categories` with images, name, `/shop?categoryId=` links, and loading/empty/error states
- [x] Home Page Featured Products fetched from `GET /api/products?limit=8` with image, name, store name, regular/discounted price, unit, availability, View All Products link, and loading/empty/error states
- [x] Home Page Special Offers fetched from `GET /api/products?limit=100` and filtered to products with a valid active discount (`discountedPrice` exists, is non-negative, and is lower than `regularPrice`)
- [x] Special Offer cards display image, product name, struck-through original price, discounted price, discount percentage badge, savings amount, unit, availability, and a Shop Now button linking to `/shop`; loading skeletons, empty state, error alert, retry, equal card heights, 4:3 image ratios, and CSS hover motion implemented
- [x] Shared product helpers (`src/lib/products.ts`) and `useSpecialOfferProducts()` reuse existing API/service/hook/card patterns without adding dependencies or fake data
- [x] Home Page Why Choose GreenBasket? section added as reusable `src/components/features/home/WhyChooseSection.tsx` after Special Offers with the exact four benefits, Lucide icons, responsive 1/2/4-column grid, equal-height cards, subtle hover effects, and no extra dependencies or content
- [x] Home Page How It Works section added as reusable `src/components/features/home/HowItWorksSection.tsx` after Why Choose with the exact five workflow steps, Lucide icons, semantic ordered list, responsive 1/2/5-step layout, subtle hover effects, reduced-motion support, and no extra dependencies or content
- [x] Reusable `src/components/features/home/` components, `src/services/catalog.ts`, `src/hooks/useCatalog.ts`, and `src/types/catalog.ts` created without fake data
- [x] Store Manager Add Product page at `/dashboard/store-manager/products/add` (`AddProductForm` + `createProduct()` service) with dynamic categories from `GET /api/categories`, backend-mirrored validation, no frontend `storeId` (backend resolves the assigned store from the session), loading/error/retry and submission states, success toast with navigation to `/dashboard/store-manager`, and a sidebar **Add Product** link to the real route
- [x] Admin Category Management at `/dashboard/admin/categories` with dynamic list, skeleton/empty/error-with-retry states, Base UI create/edit dialog (`POST`/`PATCH /api/categories`), delete confirmation dialog (`DELETE /api/categories/:id`, backend 409 for product-referenced categories surfaced), ADMIN-only dashboard guard, sidebar **Category Management** link, and list refresh after successful operations via the existing catalog service
- [x] Admin Store Management at `/dashboard/admin/stores` with dynamic store list (status badge, assigned manager, address/contact), skeleton/empty/error-with-retry states, create-store dialog (`POST /api/stores` with backend-mirrored validation), dynamic Store Manager options from `GET /api/admin/store-managers` (inactive/assigned annotations), assign/reassign dialog (`PATCH /api/stores/:id`, backend-supported reassignment), ADMIN-only guard, sidebar **Store Management** link, and list refresh after successful operations
- [x] Store Manager My Store at `/dashboard/store-manager/products` listing only the assigned store's products (image, name, category, prices/discount, unit, stock, availability) scoped by session `storeManagerId` over the complete catalog (all backend pages walked via `page`/`limit=100` — no first-100 truncation, no invented scoped endpoint), with skeleton/empty/error-with-retry states, reusable edit dialog (`PATCH /api/products/:id`, shared Add Product validation, no `storeId` sent), delete confirmation (`DELETE /api/products/:id`), sidebar **My Store** link to the real route, and Add Product success now redirecting here; backend ownership checks remain the security boundary
- [x] Admin Store Manager Management at `/dashboard/admin/store-managers` with dynamic manager list (avatar, name, email, Active/Inactive badge, assigned store names from the stores list), skeleton/empty/error-with-retry states, Activate (`PATCH /api/admin/store-managers/:id/activate`) and confirmed Deactivate (`PATCH …/deactivate`, sessions revoked server-side) actions with empty-body requests, pending/disabled states and toasts, ADMIN-only guard, and the sidebar **Manage Store Managers** link pointing to the real route
- [x] Store Manager Manage Orders at `/dashboard/store-manager/orders` using `GET /api/store-manager/orders` (paginated, assigned-store scoped server-side), order cards (number, date, customer, items/quantities, total payable, payment method/status and order-status badges), details dialog (`GET /api/store-manager/orders/:id` with delivery info, item snapshots, subtotal/discount/delivery/total), backend-supported status transitions only via `PATCH /api/store-manager/orders/:id/status` (pending/disabled + toasts + list/details refresh; payment status and stock owned by backend), skeleton/empty/error-with-retry states, backend pagination controls, and the sidebar **Manage Orders** link pointing to the real route
- [x] Store Manager Profile at `/dashboard/store-manager/profile` showing real session data (photo with initials fallback, name, email, Store Manager role badge, Active/Inactive status) with skeleton and error/retry states; name + profile-photo-URL editing via Better Auth `updateUser` (prefilled, validated, duplicate-submit-safe, session refetch + toast on success, email/role/status protected server- and client-side), STORE_MANAGER-only guard, and the sidebar **Manager Profile** link pointing to the real route
- [x] Authentication Migration Step 1: Better Auth server hosted in Next.js (`src/lib/auth.ts` + `src/lib/db.ts` + `src/app/api/auth/[...all]/route.ts`) reusing the existing MongoDB database, default `user`/`session`/`account`/`verification` collections, secret, email/password + Google config, and public-role restrictions (`NORMAL_USER`/`STORE_MANAGER`; never `ADMIN`) mirrored from `greenbasket-server`; existing Better Auth client updated to the frontend origin (same-origin default) without duplicating clients
- [x] Authentication Migration Step 2: login/registration/session/logout/role-guard flows verified end-to-end in a real browser against the frontend-hosted server (temporary `NORMAL_USER` + `STORE_MANAGER` UI accounts, wrong-password and duplicate-email errors, weak-password validation, API `ADMIN` sign-up rejection, session persistence across reload, Navbar + dashboard logout, unauthenticated redirects, and cross-role access denial for `NORMAL_USER`/`STORE_MANAGER`); temporary test accounts were deleted afterward and no existing user data was modified. Google initiation verified to the Next.js callback URL but Google returns `redirect_uri_mismatch` until `http://localhost:3000/api/auth/callback/google` is registered in Google Cloud Console; ADMIN real-account login not tested (no authorized credentials available)
- [x] `.env.local.example` documents public vs server-only auth variables (`BETTER_AUTH_URL`, `BETTER_AUTH_SECRET`, `MONGODB_URI`, Google pair); no secrets committed and no backend files modified in Migration Step 1

### Pending Assignment-10 Feature Requirements (Next Steps)
- [ ] Review Assignment-10 PDF specification and verify any additional route/role details
- [ ] Complete Better Auth migration verification: ADMIN real-account login test against the frontend-hosted server (requires authorized ADMIN credentials; none were available in Migration Step 2), register `http://localhost:3000/api/auth/callback/google` (or the deployed equivalent) in Google Cloud Console and retest Google login, review production cookie attributes, then retire Express backend auth in a later step (backend auth intentionally untouched in Migration Steps 1–2)
- [x] Store Manager dashboard overview connected to `GET /api/dashboard/store-manager/overview` with required numeric response typing and field validation, live 8-stat rendering (`totalProducts` etc.), numeric zero formatting, skeleton loading, error-with-Retry states (including 404/500/invalid payloads), no `—` placeholders on valid values, reload persistence, and backend role/assigned-store isolation verified with disposable fixtures
- [x] Customer dashboard overview connected to `GET /api/dashboard/customer/overview` with required numeric typing and recent-order payload validation, live 4-stat rendering (`totalOrders`, `pendingOrders`, `completedOrders`, `cancelledOrders`), numeric zero formatting, latest-five Recent Orders table (order number, date, total, status badge), skeleton loading, empty state, error-with-Retry states (including 500/invalid payloads), reload persistence, `NORMAL_USER`-only access with `STORE_MANAGER`/`ADMIN` route denial and API `403`, and responsive layouts verified with disposable fixtures
- [x] Customer My Cart at `/dashboard/customer/cart` using `GET /api/cart`, `PATCH /api/cart/items/:productId`, and `DELETE /api/cart/items/:productId` with validated services/types/hook, item cards (image with fallback, name, store, unit price, quantity stepper limited to `1..stockQuantity`, line subtotal, Remove), automatic summary total-quantity/total-price updates from backend responses, Proceed to Checkout placeholder, skeleton/empty/error-with-Retry states, mutation loading/disabled/toast feedback, NORMAL_USER-only access, sidebar My Cart link, and reload-persistent changes verified with disposable fixtures
- [ ] Implement the Admin dashboard overview endpoint consumed by `src/services/dashboard.ts`
- [ ] Build Shop/catalog listing, checkout/payment, Customer order-history, and remaining secondary dashboard feature pages
- [ ] Complete end-to-end testing and production build validation
