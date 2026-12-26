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
  type StatCurrency,
} from "@/components/dashboard/DashboardStatCard";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { useDashboardOverview } from "@/hooks/useDashboardOverview";
import { getAdminDashboardOverview } from "@/services/dashboard";
import type {
  AdminDashboardOverview,
  DashboardChartPanel,
} from "@/types/dashboard";

type AdminNumericStatKey = Exclude<keyof AdminDashboardOverview, "charts">;

interface StatDefinition {
  title: string;
  key: AdminNumericStatKey;
  icon: LucideIcon;
  format?: "number" | "currency";
  currency?: StatCurrency;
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
    currency: "BDT",
  },
];

const ADMIN_CHARTS: DashboardChartPanel[] = [
  {
    title: "Order Trend",
    description: "Daily marketplace order volume over the last 7 days.",
  },
  {
    title: "Sales Trend",
    description: "Daily paid marketplace sales over the last 7 days.",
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
          title="Unable to load admin overview"
          message={
            isUnavailable
              ? "The admin overview endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Admin overview statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {isLoading
              ? ADMIN_STAT_DEFINITIONS.map((definition) => (
                  <DashboardStatCardSkeleton key={definition.key} />
                ))
              : data
                ? ADMIN_STAT_DEFINITIONS.map((definition) => (
                    <DashboardStatCard
                      key={definition.key}
                      title={definition.title}
                      value={data[definition.key]}
                      icon={definition.icon}
                      format={definition.format}
                      currency={definition.currency}
                    />
                  ))
                : null}
          </section>

          <DashboardCharts
            charts={data?.charts ?? ADMIN_CHARTS}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}
