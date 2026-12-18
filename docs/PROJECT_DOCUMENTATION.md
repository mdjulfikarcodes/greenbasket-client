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

## 6. Authentication Pages (`/login` & `/register`)

The `/login` and `/register` routes use Better Auth client-only integration against the separate `greenbasket-server` backend. The frontend does not contain a Better Auth server, auth API route, or MongoDB connection.

### Better Auth Client & Utilities

```text
src/lib/
├── auth-client.ts       # createAuthClient with NEXT_PUBLIC_AUTH_BASE_URL, credentials: "include", role additional field inference, and signIn/signUp/signOut/useSession/getSession exports
└── auth-utils.ts        # Login/register form validation, safe redirect resolution, role-based home paths, and auth error message helpers
```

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

### Environment Variable

- `NEXT_PUBLIC_AUTH_BASE_URL` is required in `.env` and points to the backend Better Auth server.

> Note: End-to-end authentication requires the separate `greenbasket-server` backend to configure Better Auth (MongoDB adapter, email/password, Google OAuth, trusted origin for the frontend, credentials/CORS, and the `role` user field).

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
├── admin/page.tsx         # ADMIN dashboard overview
├── store-manager/page.tsx # STORE_MANAGER dashboard overview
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
└── DashboardStates.tsx     # API error/unavailable notices and access-denied state
```

### Dashboard Overviews

- **Admin Dashboard (`/dashboard/admin`)**: Statistics for Total Customers, Total Store Managers, Total Stores, Total Products, Total Orders, Pending Orders, Delivered Orders, and Total Revenue. Navigation: Overview, Manage Store Managers, Manage Transactions, Admin Profile.
- **Store Manager Dashboard (`/dashboard/store-manager`)**: Statistics for Total Products, Available Products, Low Stock Products, Out of Stock Products, Total Orders, Pending Orders, Completed Orders, and Total Sales. Navigation: Overview, My Store, Add Products, Manage Orders, Manager Profile.
- **Customer Dashboard (`/dashboard/customer`)**: Statistics for Total Orders, Pending Orders, Completed Orders, Cancelled Orders, and Recent Orders, plus a Recent Orders table. Navigation: Overview, My Cart, Checkout, My Orders, Profile Management.

### Dashboard Layout Spacing

- Because dashboard routes do not render the main website Navbar, `DashboardHeader` and the desktop `DashboardSidebar` stick to the top of the viewport (`top-0`) and the sidebar spans `h-screen`. This removes the leftover `top-16` / `100vh - 4rem` Navbar offset so dashboard content begins directly below the Dashboard Header on all three dashboards without altering the header, sidebar, or content padding.

### Overview API Service Preparation

- `src/services/dashboard.ts` provides separate backend overview service functions:
  - `getAdminDashboardOverview()` → `GET ${NEXT_PUBLIC_API_URL}/dashboard/admin/overview`
  - `getStoreManagerDashboardOverview()` → `GET ${NEXT_PUBLIC_API_URL}/dashboard/store-manager/overview`
  - `getCustomerDashboardOverview()` → `GET ${NEXT_PUBLIC_API_URL}/dashboard/customer/overview`
- Requests use `credentials: "include"` and `cache: "no-store"`, and normalize either a direct overview object or a `{ data: ... }` wrapper.
- `src/hooks/useDashboardOverview.ts` handles loading, success, retry, API error, and endpoint-unavailable states.
- No hardcoded or mock statistics are used. Missing values render as `—`; unavailable endpoints (404) render an empty-state notice; failed requests render a clear API error state with a Retry action.
- Dashboard types live in `src/types/dashboard.ts` and navigation configs in `src/constants/dashboard.ts`.
- Chart components are prepared without adding a chart library; they display empty states until the backend returns chart series data.
- Backend overview endpoints are still required in `greenbasket-server` for live statistics.

---

## 9. Future Development Phases

- **Phase 1 — Core Foundation & Layout**: Shared API client (`src/lib/`), auth/cart providers (`src/providers/`), shared shell components (`Navbar`, `Footer`), and UI primitives in `src/components/ui/`.
- **Phase 2 — Authentication & User Accounts**: Login and registration client functionality, validation, Better Auth client integration, and Google OAuth triggers are implemented; backend Better Auth configuration in `greenbasket-server` is still required before end-to-end authentication works.
- **Phase 3 — Catalog & Storefront**: Home Page 3-slide hero slider, dynamic categories, featured products, Special Offers, Why Choose GreenBasket, and How It Works are implemented. Product listing, search, filtering, and product detail views remain.
- **Phase 4 — Cart, Checkout & Orders**: Persistent cart state, checkout flow, order summary, and order history.
- **Phase 5 — Role-Based Dashboards & Polish**: Role-based dashboard routing, shared responsive dashboard layout, overview summary cards, loading/error/empty states, and analytics chart preparation are implemented; backend overview APIs and secondary dashboard features remain.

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

### Pending Assignment-10 Feature Requirements (Next Steps)
- [ ] Review Assignment-10 PDF specification and verify any additional route/role details
- [ ] Configure and verify the Better Auth backend in `greenbasket-server` (database, email/password, Google OAuth, CORS/trusted origins, and `role` field)
- [ ] Implement the backend dashboard overview endpoints consumed by `src/services/dashboard.ts`
- [ ] Build Shop/catalog listing, cart/checkout, and secondary dashboard feature pages
- [ ] Complete end-to-end testing and production build validation
