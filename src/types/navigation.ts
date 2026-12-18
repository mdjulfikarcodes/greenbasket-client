import type { AppRole } from "@/lib/roles";

export interface NavLinkItem {
  label: string;
  href: string;
  requiresAuth?: boolean;
}

export interface NavbarUser {
  name: string;
  email: string;
  avatarUrl?: string;
  role?: AppRole | null;
}

export interface FooterLinkItem {
  label: string;
  href: string;
}

export interface FooterLinkGroup {
  title: string;
  links: FooterLinkItem[];
}

export type SocialPlatform = "facebook" | "instagram" | "linkedin" | "x";

export interface SocialLinkItem {
  platform: SocialPlatform;
  label: string;
  href: string;
}
