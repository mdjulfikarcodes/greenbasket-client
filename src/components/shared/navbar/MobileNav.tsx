"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";
import {
  Loader2,
  LogOut,
  Menu,
  ShoppingBasket,
  ShoppingCart,
  User,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { AUTH_NAV_LINKS, BRAND_CONFIG } from "@/constants/navigation";
import {
  getVisibleNavLinks,
  isNavLinkActive,
} from "@/lib/navigation";
import { getRoleLabel } from "@/lib/roles";
import type { NavbarUser } from "@/types/navigation";

import { NavbarAvatar } from "./NavbarAvatar";

interface MobileNavProps {
  isAuthenticated: boolean;
  isAuthLoading?: boolean;
  user?: NavbarUser | null;
  dashboardHref: string;
  cartHref: string;
  isCartActive: boolean;
  cartItemCount: number;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

export function MobileNav({
  isAuthenticated,
  isAuthLoading = false,
  user,
  dashboardHref,
  cartHref,
  isCartActive,
  cartItemCount,
  onLogout,
  isLoggingOut = false,
}: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const links = getVisibleNavLinks(isAuthenticated);
  const formattedCount = cartItemCount > 99 ? "99+" : cartItemCount;

  const closeMenu = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            aria-label="Open navigation menu"
            className="border-neutral-200 bg-white text-neutral-700 transition-colors duration-200 hover:border-primary/40 hover:bg-primary/5 hover:text-primary md:hidden"
          />
        }
      >
        <Menu className="size-5" />
      </SheetTrigger>

      <SheetContent
        side="right"
        className="flex w-[85vw] max-w-sm flex-col bg-white p-0"
      >
        <SheetHeader className="border-b border-neutral-100 px-5 py-4">
          <SheetTitle className="flex items-center gap-2.5 text-left">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-2xs">
              <ShoppingBasket className="size-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-neutral-900">
              {BRAND_CONFIG.name}
            </span>
          </SheetTitle>
          <SheetDescription className="text-left text-xs text-neutral-500">
            {BRAND_CONFIG.tagline}
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1.5">
            {links.map((link) => {
              const href =
                link.requiresAuth && dashboardHref
                  ? dashboardHref
                  : link.href;
              const isActive = isNavLinkActive(pathname, href);

              return (
                <Link
                  key={link.href}
                  href={href}
                  onClick={closeMenu}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-200",
                    isActive
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-neutral-700 hover:bg-neutral-100 hover:text-primary"
                  )}
                >
                  <span>{link.label}</span>
                </Link>
              );
            })}

            <Link
              href={cartHref}
              onClick={closeMenu}
              aria-current={isCartActive ? "page" : undefined}
              className={cn(
                "flex items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors duration-200",
                isCartActive
                  ? "bg-primary/10 text-primary font-semibold"
                  : "text-neutral-700 hover:bg-neutral-100 hover:text-primary"
              )}
            >
              <span className="flex items-center gap-2">
                <ShoppingCart className="size-4" />
                <span>Cart</span>
              </span>
              <Badge
                variant={cartItemCount > 0 ? "default" : "secondary"}
                className="min-w-6 justify-center px-1.5"
              >
                {formattedCount}
              </Badge>
            </Link>
          </nav>

          <Separator className="bg-neutral-100" />

          {isAuthLoading ? (
            <div
              className="flex flex-col gap-3"
              role="status"
              aria-label="Checking your session"
            >
              <div className="h-[74px] animate-pulse rounded-xl bg-neutral-100" />
              <div className="h-10 animate-pulse rounded-lg bg-neutral-100" />
              <div className="h-10 animate-pulse rounded-lg bg-neutral-100" />
              <span className="sr-only">Checking your session...</span>
            </div>
          ) : isAuthenticated && user ? (
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-3 rounded-xl border border-neutral-200/80 bg-neutral-50/70 p-3">
                <NavbarAvatar
                  name={user.name}
                  imageUrl={user.avatarUrl}
                  className="size-10"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {user.name}
                  </p>
                  <p className="truncate text-xs text-neutral-500">
                    {user.email}
                  </p>
                  <Badge variant="secondary" className="mt-1.5">
                    {getRoleLabel(user.role ?? null)}
                  </Badge>
                </div>
              </div>

              <Link
                href="/profile"
                onClick={closeMenu}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "w-full justify-start gap-2 rounded-lg"
                )}
              >
                <User className="size-4" />
                <span>Profile</span>
              </Link>

              <Button
                variant="destructive"
                size="lg"
                disabled={isLoggingOut}
                className="w-full justify-start gap-2 rounded-lg"
                onClick={() => {
                  onLogout?.();
                  closeMenu();
                }}
              >
                {isLoggingOut ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <LogOut className="size-4" />
                )}
                <span>Logout</span>
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {AUTH_NAV_LINKS.map((link) => {
                const isRegister = link.href === "/register";
                const isActive = isNavLinkActive(pathname, link.href);

                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={closeMenu}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      buttonVariants({
                        variant: isRegister ? "default" : "outline",
                        size: "lg",
                      }),
                      "w-full rounded-lg transition-colors duration-200",
                      !isRegister && isActive && "border-primary text-primary"
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
