"use client";

import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  Clock3,
  DollarSign,
  Package,
  PackageCheck,
  PackageMinus,
  PackageX,
  ShoppingCart,
} from "lucide-react";

import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import {
  DashboardStatCard,
  DashboardStatCardSkeleton,
} from "@/components/dashboard/DashboardStatCard";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { useDashboardOverview } from "@/hooks/useDashboardOverview";
import { getStoreManagerDashboardOverview } from "@/services/dashboard";
import type {
  DashboardChartPanel,
  StoreManagerDashboardOverview,
} from "@/types/dashboard";

type StoreManagerNumericStatKey = Exclude<
  keyof StoreManagerDashboardOverview,
  "charts"
>;

interface StatDefinition {
  title: string;
  key: StoreManagerNumericStatKey;
  icon: LucideIcon;
  format?: "number" | "currency";
}

const STORE_MANAGER_STAT_DEFINITIONS: StatDefinition[] = [
  { title: "Total Products", key: "totalProducts", icon: Package },
  { title: "Available Products", key: "availableProducts", icon: PackageCheck },
  { title: "Low Stock Products", key: "lowStockProducts", icon: PackageMinus },
  {
    title: "Out of Stock Products",
    key: "outOfStockProducts",
    icon: PackageX,
  },
  { title: "Total Orders", key: "totalOrders", icon: ShoppingCart },
  { title: "Pending Orders", key: "pendingOrders", icon: Clock3 },
  { title: "Completed Orders", key: "completedOrders", icon: CheckCircle2 },
  {
    title: "Total Sales",
    key: "totalSales",
    icon: DollarSign,
    format: "currency",
  },
];

const STORE_MANAGER_CHARTS: DashboardChartPanel[] = [
  {
    title: "Order Trend",
    description: "Daily order volume for your assigned store over the last 7 days.",
  },
  {
    title: "Sales Trend",
    description: "Daily paid sales for your assigned store over the last 7 days.",
  },
];

export default function StoreManagerDashboardPage() {
  const { data, isLoading, error, errorCode, refetch } =
    useDashboardOverview<StoreManagerDashboardOverview>(
      getStoreManagerDashboardOverview
    );

  const isUnavailable = errorCode === "NOT_AVAILABLE";

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Store Manager Overview
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Store performance
        </h2>
        <p className="text-sm text-neutral-600">
          Live product, inventory, orders, and sales statistics from the backend
          overview API.
        </p>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title="Unable to load store manager overview"
          message={
            isUnavailable
              ? "The store manager overview endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Store manager overview statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {isLoading
              ? STORE_MANAGER_STAT_DEFINITIONS.map((definition) => (
                  <DashboardStatCardSkeleton key={definition.key} />
                ))
              : data
                ? STORE_MANAGER_STAT_DEFINITIONS.map((definition) => (
                    <DashboardStatCard
                      key={definition.key}
                      title={definition.title}
                      value={data[definition.key]}
                      icon={definition.icon}
                      format={definition.format}
                    />
                  ))
                : null}
          </section>

          <DashboardCharts
            charts={data?.charts ?? STORE_MANAGER_CHARTS}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}
