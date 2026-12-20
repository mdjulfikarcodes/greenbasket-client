"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "cn";
import { ShoppingBasket, ShoppingCart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AUTH_NAV_LINKS, BRAND_CONFIG } from "@/constants/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { isNavLinkActive } from "@/lib/navigation";
import {
  getDashboardPathForRole,
  normalizeAppRole,
} from "@/lib/roles";
import { useCartContext } from "@/providers/CartProvider";
import type { NavbarUser } from "@/types/navigation";

import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";
import { ProfileDropdown } from "./ProfileDropdown";

const CUSTOMER_CART_PATH = "/dashboard/customer/cart";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const { itemCount } = useCartContext();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const sessionUser = session?.user;
  const role = normalizeAppRole(sessionUser?.role);
  const isAuthenticated = Boolean(sessionUser);
  const dashboardHref = getDashboardPathForRole(role) ?? "/dashboard";
  const user: NavbarUser | null = sessionUser
    ? {
        name: sessionUser.name,
        email: sessionUser.email,
        avatarUrl: sessionUser.image ?? undefined,
        role,
      }
    : null;
  const safeCartCount = Math.max(0, itemCount);
  const formattedCount = safeCartCount > 99 ? "99+" : safeCartCount;
  const cartHref =
    !isPending && !isAuthenticated
      ? `/login?redirect=${encodeURIComponent(CUSTOMER_CART_PATH)}`
      : CUSTOMER_CART_PATH;
  const isCartActive = isNavLinkActive(pathname, CUSTOMER_CART_PATH);

  async function handleLogout() {
    if (isLoggingOut) {
      return;
    }

    setIsLoggingOut(true);

    try {
      const { error } = await signOut();

      if (error) {
        return;
      }

      if (pathname.startsWith("/dashboard")) {
        router.replace("/login");
      }

      router.refresh();
    } catch {
      return;
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b border-neutral-200/80 bg-white/95 shadow-2xs backdrop-blur-md supports-[backdrop-filter]:bg-white/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-lg py-1 transition-opacity duration-200 hover:opacity-90"
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs transition-transform duration-200 group-hover:scale-105">
            <ShoppingBasket className="size-5" />
          </span>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-bold tracking-tight text-neutral-900">
              {BRAND_CONFIG.name}
            </span>
            <span className="text-[11px] font-medium tracking-wide text-primary">
              {BRAND_CONFIG.tagline}
            </span>
          </div>
        </Link>

        <DesktopNav
          isAuthenticated={isAuthenticated}
          dashboardHref={dashboardHref}
        />

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href={cartHref}
            aria-label={`Shopping cart with ${safeCartCount} ${
              safeCartCount === 1 ? "item" : "items"
            }`}
            aria-current={isCartActive ? "page" : undefined}
            className={cn(
              "relative inline-flex size-9 items-center justify-center rounded-full border transition-colors duration-200",
              isCartActive
                ? "border-primary/40 bg-primary/10 text-primary"
                : "border-neutral-200 bg-white text-neutral-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
            )}
          >
            <ShoppingCart className="size-4" />
            <Badge
              variant={safeCartCount > 0 ? "default" : "secondary"}
              className="absolute -top-1.5 -right-1.5 h-4.5 min-w-4.5 justify-center px-1 text-[10px] font-semibold leading-none shadow-2xs"
            >
              {formattedCount}
            </Badge>
          </Link>

          <div className="hidden items-center gap-2 md:flex">
            {isPending ? (
              <>
                <div className="h-9 w-20 animate-pulse rounded-lg bg-neutral-200/80" />
                <div className="h-9 w-24 animate-pulse rounded-lg bg-neutral-200/80" />
              </>
            ) : isAuthenticated && user ? (
              <ProfileDropdown
                user={user}
                dashboardHref={dashboardHref}
                onLogout={handleLogout}
                isLoggingOut={isLoggingOut}
              />
            ) : (
              AUTH_NAV_LINKS.map((link) => {
                const isRegister = link.href === "/register";
                const isActive = isNavLinkActive(pathname, link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      buttonVariants({
                        variant: isRegister ? "default" : "ghost",
                        size: "sm",
                      }),
                      "h-9 rounded-lg px-3.5 font-medium transition-colors duration-200",
                      !isRegister &&
                        (isActive
                          ? "bg-primary/10 text-primary font-semibold"
                          : "text-neutral-700 hover:bg-neutral-100 hover:text-primary")
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })
            )}
          </div>

          <MobileNav
            isAuthenticated={isAuthenticated}
            isAuthLoading={isPending}
            user={user}
            dashboardHref={dashboardHref}
            cartHref={cartHref}
            isCartActive={isCartActive}
            cartItemCount={safeCartCount}
            onLogout={handleLogout}
            isLoggingOut={isLoggingOut}
          />
        </div>
      </div>
    </header>
  );
}
