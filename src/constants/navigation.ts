import type {
  FooterLinkGroup,
  NavLinkItem,
  SocialLinkItem,
} from "@/types/navigation";

export const BRAND_CONFIG = {
  name: "GreenBasket",
  tagline: "Fresh & Organic",
  description:
    "Your trusted online grocery marketplace for farm-fresh organic produce, pantry staples, and everyday essentials delivered with care.",
  copyrightYear: 2026,
} as const;

export const PRIMARY_NAV_LINKS: NavLinkItem[] = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/shop" },
  { label: "Dashboard", href: "/dashboard", requiresAuth: true },
];

export const AUTH_NAV_LINKS: NavLinkItem[] = [
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
];

export const FOOTER_LINK_GROUPS: FooterLinkGroup[] = [
  {
    title: "Quick Links",
    links: [
      { label: "Home", href: "/" },
      { label: "Shop", href: "/shop" },
      { label: "Cart", href: "/cart" },
      { label: "Dashboard", href: "/dashboard" },
    ],
  },
  {
    title: "Customer Support",
    links: [
      { label: "Help Center", href: "/support" },
      { label: "Shipping & Delivery", href: "/shipping" },
      { label: "Returns & Refunds", href: "/returns" },
      { label: "Contact Us", href: "/contact" },
    ],
  },
];

export const SOCIAL_LINKS: SocialLinkItem[] = [
  {
    platform: "facebook",
    label: "GreenBasket on Facebook",
    href: "https://facebook.com",
  },
  {
    platform: "instagram",
    label: "GreenBasket on Instagram",
    href: "https://instagram.com",
  },
  {
    platform: "linkedin",
    label: "GreenBasket on LinkedIn",
    href: "https://linkedin.com",
  },
  {
    platform: "x",
    label: "GreenBasket on X",
    href: "https://x.com",
  },
];
