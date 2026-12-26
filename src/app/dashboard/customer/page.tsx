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
  | "cancelledOrders";

interface StatDefinition {
  title: string;
  key: CustomerNumericStatKey;
  icon: LucideIcon;
}

const CUSTOMER_CHART_PANELS: DashboardChartPanel[] = [
  {
    title: "Order Activity",
    description: "Your daily order activity over the last 7 days.",
  },
  {
    title: "Spending Overview",
    description: "Your daily paid spending over the last 7 days.",
  },
];

const CUSTOMER_STAT_DEFINITIONS: StatDefinition[] = [
  { title: "Total Orders", key: "totalOrders", icon: ShoppingCart },
  { title: "Pending Orders", key: "pendingOrders", icon: Clock3 },
  { title: "Completed Orders", key: "completedOrders", icon: CheckCircle2 },
  { title: "Cancelled Orders", key: "cancelledOrders", icon: XCircle },
];

function formatOrderCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function formatOrderDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
  }).format(date);
}

function getOrderStatusBadgeVariant(
  status: string
): "default" | "secondary" | "destructive" | "outline" {
  const normalized = status.toLowerCase();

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

function getOrderNumber(order: RecentCustomerOrder): string {
  return order.orderNumber.trim() || order.id;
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
          title="Unable to load customer overview"
          message={
            isUnavailable
              ? "The customer overview endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : (
        <>
          <section
            aria-label="Customer overview statistics"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {isLoading
              ? CUSTOMER_STAT_DEFINITIONS.map((definition) => (
                  <DashboardStatCardSkeleton key={definition.key} />
                ))
              : data
                ? CUSTOMER_STAT_DEFINITIONS.map((definition) => (
                    <DashboardStatCard
                      key={definition.key}
                      title={definition.title}
                      value={data[definition.key]}
                      icon={definition.icon}
                    />
                  ))
                : null}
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
                  {[1, 2, 3, 4, 5].map((row) => (
                    <div
                      key={row}
                      className="h-12 animate-pulse rounded-lg bg-neutral-200/80"
                    />
                  ))}
                </div>
              ) : recentOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-neutral-200 text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                        <th className="px-3 py-2.5">Order Number</th>
                        <th className="px-3 py-2.5">Order Date</th>
                        <th className="px-3 py-2.5">Total Amount</th>
                        <th className="px-3 py-2.5">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentOrders.map((order) => (
                        <tr
                          key={order.id}
                          className="border-b border-neutral-100 last:border-b-0"
                        >
                          <td className="px-3 py-3 font-medium text-neutral-900">
                            {getOrderNumber(order)}
                          </td>
                          <td className="px-3 py-3 text-neutral-600">
                            {formatOrderDate(order.createdAt)}
                          </td>
                          <td className="px-3 py-3 text-neutral-700">
                            {formatOrderCurrency(order.total)}
                          </td>
                          <td className="px-3 py-3">
                            <Badge variant={getOrderStatusBadgeVariant(order.status)}>
                              {order.status}
                            </Badge>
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
                    No recent orders to display yet
                  </p>
                  <p className="max-w-sm text-xs leading-relaxed text-neutral-500">
                    Your latest orders will appear here as soon as there is order
                    activity.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <DashboardCharts
            charts={data?.charts ?? CUSTOMER_CHART_PANELS}
            isLoading={isLoading}
          />
        </>
      )}
    </div>
  );
}
