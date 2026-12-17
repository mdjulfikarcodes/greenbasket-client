"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "cn";

import { getVisibleNavLinks, isNavLinkActive } from "@/lib/navigation";

interface DesktopNavProps {
  isAuthenticated: boolean;
}

export function DesktopNav({ isAuthenticated }: DesktopNavProps) {
  const pathname = usePathname();
  const links = getVisibleNavLinks(isAuthenticated);

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden items-center gap-1 md:flex"
    >
      {links.map((link) => {
        const isActive = isNavLinkActive(pathname, link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={isActive ? "page" : undefined}
            className={cn(
              "relative rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-200",
              isActive
                ? "bg-primary/10 text-primary font-semibold"
                : "text-neutral-600 hover:bg-neutral-100 hover:text-primary"
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
