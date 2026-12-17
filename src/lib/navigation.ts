import { PRIMARY_NAV_LINKS } from "@/constants/navigation";
import type { NavLinkItem } from "@/types/navigation";

/**
 * Returns the primary navigation links filtered by authentication state.
 */
export function getVisibleNavLinks(isAuthenticated: boolean): NavLinkItem[] {
  return PRIMARY_NAV_LINKS.filter(
    (link) => !link.requiresAuth || isAuthenticated
  );
}

/**
 * Determines whether a route path should be styled as active.
 */
export function isNavLinkActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Extracts up to two uppercase initials from a user display name.
 */
export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "GB";
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
