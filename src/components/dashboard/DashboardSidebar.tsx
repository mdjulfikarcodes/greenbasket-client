"use client";

import Link from "next/link";
import { Loader2, LogOut, ShoppingBasket, Store } from "lucide-react";
import { cn } from "cn";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  DASHBOARD_NAV_ITEMS,
  DASHBOARD_ROLE_META,
} from "@/constants/dashboard";
import { getRoleLabel, type AppRole } from "@/lib/roles";

export interface DashboardSidebarProps {
  role: AppRole;
  pathname: string;
  mobileOpen: boolean;
  onMobileOpenChange: (open: boolean) => void;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

function SidebarBody({
  role,
  pathname,
  onLogout,
  isLoggingOut = false,
  onNavigate,
}: {
  role: AppRole;
  pathname: string;
  onLogout: () => void;
  isLoggingOut?: boolean;
  onNavigate?: () => void;
}) {
  const meta = DASHBOARD_ROLE_META[role];
  const navItems = DASHBOARD_NAV_ITEMS[role];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-neutral-200/80 px-5 py-5 pr-12 lg:pr-5">
        <Link
          href={meta.homePath}
          onClick={onNavigate}
          className="flex items-center gap-2.5 rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <ShoppingBasket className="size-5" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold tracking-tight text-neutral-900">
              GreenBasket
            </span>
            <span className="block truncate text-xs font-medium text-primary">
              {getRoleLabel(role)}
            </span>
          </span>
        </Link>
      </div>

      <nav
        aria-label="Dashboard navigation"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-neutral-400 uppercase">
          Navigation
        </p>
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors duration-200",
                isActive
                  ? "bg-primary/10 font-semibold text-primary"
                  : "font-medium text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              )}
            >
              <Icon className="size-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-neutral-200/80 p-3">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
        >
          <Store className="size-4 shrink-0" />
          <span>Back to Storefront</span>
        </Link>
        <Button
          type="button"
          variant="ghost"
          disabled={isLoggingOut}
          onClick={onLogout}
          className="w-full justify-start gap-3 px-3 text-sm font-medium text-neutral-600 hover:bg-destructive/10 hover:text-destructive"
        >
          {isLoggingOut ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogOut className="size-4" />
          )}
          <span>Logout</span>
        </Button>
      </div>
    </div>
  );
}

export function DashboardSidebar({
  role,
  pathname,
  mobileOpen,
  onMobileOpenChange,
  onLogout,
  isLoggingOut = false,
}: DashboardSidebarProps) {
  const meta = DASHBOARD_ROLE_META[role];

  return (
    <>
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-72 shrink-0 border-r border-neutral-200/80 bg-white lg:flex lg:flex-col">
        <SidebarBody
          role={role}
          pathname={pathname}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent
          side="left"
          className="w-72 max-w-[85vw] gap-0 border-r border-neutral-200 bg-white p-0"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>{meta.title} navigation</SheetTitle>
            <SheetDescription>
              Navigate between sections of your dashboard.
            </SheetDescription>
          </SheetHeader>
          <SidebarBody
            role={role}
            pathname={pathname}
            onLogout={onLogout}
            isLoggingOut={isLoggingOut}
            onNavigate={() => onMobileOpenChange(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}
