"use client";

import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  Clock3,
  DollarSign,
  Package,
  ShoppingCart,
  Store,
  UserCog,
  Users,
} from "lucide-react";

import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import {
  DashboardStatCard,
  DashboardStatCardSkeleton,
} from "@/components/dashboard/DashboardStatCard";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { useDashboardOverview } from "@/hooks/useDashboardOverview";
import { getAdminDashboardOverview } from "@/services/dashboard";
import type {
  AdminDashboardOverview,
  DashboardChartPanel,
} from "@/types/dashboard";

interface StatDefinition {
  title: string;
  key: keyof AdminDashboardOverview;
  icon: LucideIcon;
  format?: "number" | "currency";
}

const ADMIN_STAT_DEFINITIONS: StatDefinition[] = [
  { title: "Total Customers", key: "totalCustomers", icon: Users },
  { title: "Total Store Managers", key: "totalStoreManagers", icon: UserCog },
  { title: "Total Stores", key: "totalStores", icon: Store },
  { title: "Total Products", key: "totalProducts", icon: Package },
  { title: "Total Orders", key: "totalOrders", icon: ShoppingCart },
  { title: "Pending Orders", key: "pendingOrders", icon: Clock3 },
  { title: "Delivered Orders", key: "deliveredOrders", icon: CheckCircle2 },
  {
    title: "Total Revenue",
    key: "totalRevenue",
    icon: DollarSign,
    format: "currency",
  },
];

const ADMIN_CHARTS: DashboardChartPanel[] = [
  {
    title: "Order & Revenue Analytics",
    description: "Track marketplace order volume and revenue performance over time.",
  },
  {
    title: "Marketplace Distribution",
    description: "Compare stores, products, and account activity across GreenBasket.",
  },
];

export default function AdminDashboardPage() {
  const { data, isLoading, error, errorCode, refetch } =
    useDashboardOverview<AdminDashboardOverview>(getAdminDashboardOverview);

  const isUnavailable = errorCode === "NOT_AVAILABLE";

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Admin Overview
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Marketplace overview
        </h2>
        <p className="text-sm text-neutral-600">
          Live platform statistics from the backend overview API.
        </p>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title={
            isUnavailable
              ? "Admin overview data is not available yet"
              : "Unable to load admin overview"
          }
          message={
            isUnavailable
              ? "The backend admin overview endpoint has not been connected yet. Statistics will appear here once the API is available."
              : error
          }
          onRetry={isUnavailable ? undefined : refetch}
        />
      ) : null}

      <section
        aria-label="Admin overview statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {isLoading
          ? ADMIN_STAT_DEFINITIONS.map((definition) => (
              <DashboardStatCardSkeleton key={definition.key} />
            ))
          : ADMIN_STAT_DEFINITIONS.map((definition) => (
              <DashboardStatCard
                key={definition.key}
                title={definition.title}
                value={data?.[definition.key] ?? null}
                icon={definition.icon}
                format={definition.format}
              />
            ))}
      </section>

      <DashboardCharts charts={ADMIN_CHARTS} isLoading={isLoading} />
    </div>
  );
}
