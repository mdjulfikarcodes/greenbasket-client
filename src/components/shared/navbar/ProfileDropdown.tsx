"use client";

import Link from "next/link";
import { ChevronDown, LayoutDashboard, LogOut, User } from "lucide-react";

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
import { getUserInitials } from "@/lib/navigation";
import type { NavbarUser } from "@/types/navigation";

interface ProfileDropdownProps {
  user: NavbarUser;
  onLogout?: () => void;
}

export function ProfileDropdown({ user, onLogout }: ProfileDropdownProps) {
  const initials = getUserInitials(user.name);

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
        <span className="flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
          {initials}
        </span>
        <span className="max-w-28 truncate text-sm font-medium">
          {user.name}
        </span>
        <ChevronDown className="size-3.5 text-neutral-500" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-56 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5">
            <p className="truncate text-sm font-semibold text-neutral-900">
              {user.name}
            </p>
            <p className="truncate text-xs font-normal text-neutral-500">
              {user.email}
            </p>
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
            render={<Link href="/dashboard" className="cursor-pointer" />}
          >
            <LayoutDashboard className="size-4" />
            <span>Dashboard</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          className="cursor-pointer"
          onClick={onLogout}
        >
          <LogOut className="size-4" />
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
