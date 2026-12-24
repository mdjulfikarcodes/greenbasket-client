import {
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  Package,
  PackagePlus,
  Settings,
  ShoppingCart,
  Sparkles,
  Store,
  Tags,
  UserCog,
  Wallet,
} from "lucide-react";

import type { AppRole } from "@/lib/roles";
import type { DashboardNavItem, DashboardRoleMeta } from "@/types/dashboard";

export const DASHBOARD_NAV_ITEMS: Record<AppRole, DashboardNavItem[]> = {
  ADMIN: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    {
      label: "Category Management",
      href: "/dashboard/admin/categories",
      icon: Tags,
    },
    {
      label: "Store Management",
      href: "/dashboard/admin/stores",
      icon: Store,
    },
    {
      label: "Manage Store Managers",
      href: "/dashboard/admin/store-managers",
      icon: UserCog,
    },
    {
      label: "Manage Transactions",
      href: "/dashboard/admin/transactions",
      icon: CreditCard,
    },
    {
      label: "Admin Profile",
      href: "/dashboard/admin/profile",
      icon: Settings,
    },
  ],
  STORE_MANAGER: [
    {
      label: "Overview",
      href: "/dashboard/store-manager",
      icon: LayoutDashboard,
    },
    {
      label: "My Store",
      href: "/dashboard/store-manager/products",
      icon: Store,
    },
    {
      label: "Add Product",
      href: "/dashboard/store-manager/products/add",
      icon: PackagePlus,
    },
    {
      label: "Manage Orders",
      href: "/dashboard/store-manager/orders",
      icon: ClipboardList,
    },
    {
      label: "Manager Profile",
      href: "/dashboard/store-manager/profile",
      icon: Settings,
    },
  ],
  NORMAL_USER: [
    {
      label: "Overview",
      href: "/dashboard/customer",
      icon: LayoutDashboard,
    },
    {
      label: "AI Assistant",
      href: "/dashboard/customer/assistant",
      icon: Sparkles,
    },
    {
      label: "My Cart",
      href: "/dashboard/customer/cart",
      icon: ShoppingCart,
    },
    {
      label: "Checkout",
      href: "/dashboard/customer/checkout",
      icon: Wallet,
    },
    {
      label: "My Orders",
      href: "/dashboard/customer/orders",
      icon: Package,
    },
    {
      label: "Profile Management",
      href: "/dashboard/customer/profile",
      icon: Settings,
    },
  ],
};

export const DASHBOARD_ROLE_META: Record<AppRole, DashboardRoleMeta> = {
  ADMIN: {
    title: "Admin Dashboard",
    subtitle: "Monitor customers, stores, products, orders, and revenue.",
    homePath: "/dashboard/admin",
  },
  STORE_MANAGER: {
    title: "Store Manager Dashboard",
    subtitle: "Track products, inventory, orders, and store sales.",
    homePath: "/dashboard/store-manager",
  },
  NORMAL_USER: {
    title: "Customer Dashboard",
    subtitle: "Review your orders and manage your GreenBasket account.",
    homePath: "/dashboard/customer",
  },
};
