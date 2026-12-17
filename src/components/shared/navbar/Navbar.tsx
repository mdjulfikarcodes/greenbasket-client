"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import { ShoppingBasket, ShoppingCart } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AUTH_NAV_LINKS, BRAND_CONFIG } from "@/constants/navigation";
import { isNavLinkActive } from "@/lib/navigation";
import type { NavbarUser } from "@/types/navigation";

import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";
import { ProfileDropdown } from "./ProfileDropdown";

export interface NavbarProps {
  user?: NavbarUser | null;
  cartItemCount?: number;
  onLogout?: () => void;
}

export function Navbar({
  user = null,
  cartItemCount = 0,
  onLogout,
}: NavbarProps) {
  const pathname = usePathname();
  const isAuthenticated = Boolean(user);
  const safeCartCount = Math.max(0, cartItemCount);
  const formattedCount = safeCartCount > 99 ? "99+" : safeCartCount;
  const isCartActive = isNavLinkActive(pathname, "/cart");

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

        <DesktopNav isAuthenticated={isAuthenticated} />

        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/cart"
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
            {isAuthenticated && user ? (
              <ProfileDropdown user={user} onLogout={onLogout} />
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
            user={user}
            cartItemCount={safeCartCount}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
}
