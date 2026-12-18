"use client";

import { useState } from "react";
import { ChevronDown, Loader2, LogOut } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getRoleLabel, type AppRole } from "@/lib/roles";
import { getUserInitials } from "@/lib/navigation";
import type { DashboardUser } from "@/types/dashboard";

export interface DashboardProfileProps {
  user: DashboardUser;
  role: AppRole;
  onLogout: () => void;
  isLoggingOut?: boolean;
}

export function DashboardProfile({
  user,
  role,
  onLogout,
  isLoggingOut = false,
}: DashboardProfileProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const roleLabel = getRoleLabel(role);
  const displayImage = user.image && !imageFailed ? user.image : null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            className="h-11 gap-2.5 rounded-full px-1.5 pr-2.5 text-left transition-colors hover:bg-neutral-100"
          />
        }
      >
        <span className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary/10 text-xs font-semibold text-primary">
          {displayImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={displayImage}
              alt={user.name}
              className="size-full object-cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            getUserInitials(user.name)
          )}
        </span>
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="max-w-24 truncate text-sm font-semibold text-neutral-900 sm:max-w-40">
            {user.name}
          </span>
          <span className="text-[11px] font-medium text-primary">
            {roleLabel}
          </span>
        </span>
        <ChevronDown className="size-3.5 shrink-0 text-neutral-500" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-60 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="space-y-1 px-2 py-1.5">
            <p className="truncate text-sm font-semibold text-neutral-900">
              {user.name}
            </p>
            <p className="truncate text-xs font-normal text-neutral-500">
              {user.email}
            </p>
            <Badge variant="secondary" className="mt-1">
              {roleLabel}
            </Badge>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isLoggingOut}
          className="cursor-pointer"
          onClick={onLogout}
        >
          {isLoggingOut ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogOut className="size-4" />
          )}
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
