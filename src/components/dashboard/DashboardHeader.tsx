"use client";

import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DashboardProfile } from "@/components/dashboard/DashboardProfile";
import type { AppRole } from "@/lib/roles";
import type { DashboardUser } from "@/types/dashboard";

export interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
  user: DashboardUser;
  role: AppRole;
  onMenuClick: () => void;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function DashboardHeader({
  title,
  subtitle,
  user,
  role,
  onMenuClick,
  onLogout,
  isLoggingOut = false,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-16 z-30 border-b border-neutral-200/80 bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/85">
      <div className="flex h-16 w-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Open dashboard navigation"
            onClick={onMenuClick}
            className="size-9 shrink-0 border-neutral-200 bg-white lg:hidden"
          >
            <Menu className="size-4" />
          </Button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-neutral-900 sm:text-lg">
              {title}
            </h1>
            {subtitle ? (
              <p className="hidden truncate text-xs text-neutral-500 sm:block">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        <DashboardProfile
          user={user}
          role={role}
          onLogout={onLogout}
          isLoggingOut={isLoggingOut}
        />
      </div>
    </header>
  );
}
