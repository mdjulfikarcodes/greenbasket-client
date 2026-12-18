export type AppRole = "ADMIN" | "STORE_MANAGER" | "NORMAL_USER";

export const APP_ROLES: readonly AppRole[] = [
  "ADMIN",
  "STORE_MANAGER",
  "NORMAL_USER",
];

export const ROLE_DASHBOARD_PATHS: Record<AppRole, string> = {
  ADMIN: "/dashboard/admin",
  STORE_MANAGER: "/dashboard/store-manager",
  NORMAL_USER: "/dashboard/customer",
};

export const ROLE_LABELS: Record<AppRole, string> = {
  ADMIN: "Admin",
  STORE_MANAGER: "Store Manager",
  NORMAL_USER: "Customer",
};

export function normalizeAppRole(value: unknown): AppRole | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim().toUpperCase();

  return APP_ROLES.includes(normalized as AppRole)
    ? (normalized as AppRole)
    : null;
}

export function getDashboardPathForRole(role: unknown): string | null {
  const normalizedRole = normalizeAppRole(role);
  return normalizedRole ? ROLE_DASHBOARD_PATHS[normalizedRole] : null;
}

export function getRoleLabel(role: AppRole | null): string {
  return role ? ROLE_LABELS[role] : "Unknown role";
}

export function getRequiredRoleForPath(pathname: string): AppRole | null {
  if (pathname === "/dashboard/admin" || pathname.startsWith("/dashboard/admin/")) {
    return "ADMIN";
  }

  if (
    pathname === "/dashboard/store-manager" ||
    pathname.startsWith("/dashboard/store-manager/")
  ) {
    return "STORE_MANAGER";
  }

  if (
    pathname === "/dashboard/customer" ||
    pathname.startsWith("/dashboard/customer/")
  ) {
    return "NORMAL_USER";
  }

  return null;
}
