"use client";

import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  Clock3,
  History,
  ShoppingCart,
  XCircle,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import {
  DashboardStatCard,
  DashboardStatCardSkeleton,
} from "@/components/dashboard/DashboardStatCard";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { useDashboardOverview } from "@/hooks/useDashboardOverview";
import { getCustomerDashboardOverview } from "@/services/dashboard";
import type {
  CustomerDashboardOverview,
  DashboardChartPanel,
  RecentCustomerOrder,
} from "@/types/dashboard";

type CustomerNumericStatKey =
  | "totalOrders"
  | "pendingOrders"
  | "completedOrders"
  | "cancelledOrders"
  | "recentOrdersCount";

interface StatDefinition {
  title: string;
  key: CustomerNumericStatKey;
  icon: LucideIcon;
}

const CUSTOMER_CHART_PANELS: DashboardChartPanel[] = [
  {
    title: "Order Activity",
    description: "Review how your GreenBasket orders change over time.",
  },
  {
    title: "Spending Overview",
    description: "Track your order totals and spending patterns over time.",
  },
];

const CUSTOMER_STAT_DEFINITIONS: StatDefinition[] = [
  { title: "Total Orders", key: "totalOrders", icon: ShoppingCart },
  { title: "Pending Orders", key: "pendingOrders", icon: Clock3 },
  { title: "Completed Orders", key: "completedOrders", icon: CheckCircle2 },
  { title: "Cancelled Orders", key: "cancelledOrders", icon: XCircle },
  { title: "Recent Orders", key: "recentOrdersCount", icon: History },
];

function formatOrderCurrency(value?: number): string {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return "—";
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatOrderDate(value?: string): string {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(date);
}

function getOrderStatusBadgeVariant(
  status?: string
): "default" | "secondary" | "destructive" | "outline" {
  const normalized = status?.toLowerCase();

  if (
    normalized === "completed" ||
    normalized === "delivered" ||
    normalized === "confirmed"
  ) {
    return "default";
  }

  if (normalized === "cancelled" || normalized === "canceled" || normalized === "failed") {
    return "destructive";
  }

  if (normalized === "pending" || normalized === "processing") {
    return "secondary";
  }

  return "outline";
}

function getOrderIdentifier(order: RecentCustomerOrder): string {
  return order.id ?? order.orderNumber ?? "—";
}

function getRecentOrdersValue(
  data: CustomerDashboardOverview | null
): number | null {
  if (!data) {
    return null;
  }

  if (typeof data.recentOrdersCount === "number") {
    return data.recentOrdersCount;
  }

  if (Array.isArray(data.recentOrders)) {
    return data.recentOrders.length;
  }

  return null;
}

export default function CustomerDashboardPage() {
  const { data, isLoading, error, errorCode, refetch } =
    useDashboardOverview<CustomerDashboardOverview>(
      getCustomerDashboardOverview
    );

  const isUnavailable = errorCode === "NOT_AVAILABLE";
  const recentOrders = data?.recentOrders ?? [];

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Customer Overview
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Your order summary
        </h2>
        <p className="text-sm text-neutral-600">
          Live order statistics from the backend overview API.
        </p>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title={
            isUnavailable
              ? "Customer overview data is not available yet"
              : "Unable to load customer overview"
          }
          message={
            isUnavailable
              ? "The backend customer overview endpoint has not been connected yet. Statistics will appear here once the API is available."
              : error
          }
          onRetry={isUnavailable ? undefined : refetch}
        />
      ) : null}

      <section
        aria-label="Customer overview statistics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5"
      >
        {isLoading
          ? CUSTOMER_STAT_DEFINITIONS.map((definition) => (
              <DashboardStatCardSkeleton key={definition.key} />
            ))
          : CUSTOMER_STAT_DEFINITIONS.map((definition) => (
              <DashboardStatCard
                key={definition.key}
                title={definition.title}
                value={
                  definition.key === "recentOrdersCount"
                    ? getRecentOrdersValue(data)
                    : data?.[definition.key] ?? null
                }
                icon={definition.icon}
              />
            ))}
      </section>

      <Card className="border-0 shadow-sm ring-1 ring-neutral-200/80">
        <CardHeader>
          <CardTitle className="text-neutral-900">Recent Orders</CardTitle>
          <CardDescription>
            Your latest GreenBasket orders from the backend overview API.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="h-12 animate-pulse rounded-lg bg-neutral-200/80"
                />
              ))}
            </div>
          ) : recentOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    <th className="px-3 py-2.5">Order</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Amount</th>
                    <th className="px-3 py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders.map((order, index) => (
                    <tr
                      key={`${getOrderIdentifier(order)}-${index}`}
                      className="border-b border-neutral-100 last:border-b-0"
                    >
                      <td className="px-3 py-3 font-medium text-neutral-900">
                        {getOrderIdentifier(order)}
                      </td>
                      <td className="px-3 py-3">
                        <Badge variant={getOrderStatusBadgeVariant(order.status)}>
                          {order.status?.trim() || "—"}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-neutral-700">
                        {formatOrderCurrency(order.total)}
                      </td>
                      <td className="px-3 py-3 text-neutral-600">
                        {formatOrderDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-neutral-200 bg-neutral-50/60 px-4 py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
                <History className="size-5" />
              </span>
              <p className="text-sm font-medium text-neutral-700">
                {error
                  ? "Recent orders could not be loaded"
                  : "No recent orders to display yet"}
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-neutral-500">
                {error
                  ? "Recent orders will appear here once the backend overview API is available."
                  : "Your latest orders will appear here as soon as there is order activity."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <DashboardCharts
        charts={CUSTOMER_CHART_PANELS}
        isLoading={isLoading}
      />
    </div>
  );
}
