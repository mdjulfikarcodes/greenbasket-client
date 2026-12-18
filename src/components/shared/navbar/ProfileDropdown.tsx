"use client";

import Link from "next/link";
import {
  ChevronDown,
  LayoutDashboard,
  Loader2,
  LogOut,
  User,
} from "lucide-react";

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
import { getRoleLabel } from "@/lib/roles";
import type { NavbarUser } from "@/types/navigation";

import { NavbarAvatar } from "./NavbarAvatar";

interface ProfileDropdownProps {
  user: NavbarUser;
  dashboardHref: string;
  onLogout?: () => void;
  isLoggingOut?: boolean;
}

export function ProfileDropdown({
  user,
  dashboardHref,
  onLogout,
  isLoggingOut = false,
}: ProfileDropdownProps) {
  const roleLabel = getRoleLabel(user.role ?? null);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-2 rounded-full border-neutral-200 bg-white pr-2.5 pl-1.5 text-neutral-700 shadow-2xs transition-all duration-200 hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
          />
        }
      >
        <NavbarAvatar
          name={user.name}
          imageUrl={user.avatarUrl}
          className="size-6"
        />
        <span className="max-w-28 truncate text-sm font-medium">
          {user.name}
        </span>
        <ChevronDown className="size-3.5 text-neutral-500" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-60 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <div className="flex items-center gap-2.5">
              <NavbarAvatar
                name={user.name}
                imageUrl={user.avatarUrl}
                className="size-9"
              />
              <div className="min-w-0 space-y-0.5">
                <p className="truncate text-sm font-semibold text-neutral-900">
                  {user.name}
                </p>
                <p className="truncate text-xs font-normal text-neutral-500">
                  {user.email}
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="mt-2">
              {roleLabel}
            </Badge>
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            render={<Link href="/profile" className="cursor-pointer" />}
          >
            <User className="size-4" />
            <span>Profile</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            render={<Link href={dashboardHref} className="cursor-pointer" />}
          >
            <LayoutDashboard className="size-4" />
            <span>Dashboard</span>
          </DropdownMenuItem>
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
