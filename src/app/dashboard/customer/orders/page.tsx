"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "cn";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  PackageOpen,
  XCircle,
} from "lucide-react";

import { CancelOrderDialog } from "@/components/dashboard/CancelOrderDialog";
import { CustomerOrderDetailsDialog } from "@/components/dashboard/CustomerOrderDetailsDialog";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/OrderBadges";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCustomerOrders } from "@/hooks/useCatalog";
import {
  formatOrderDate,
  isOrderCancellable,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import { formatProductPrice } from "@/lib/products";
import type { Order } from "@/types/catalog";

const ORDERS_PAGE_LIMIT = 10;

function OrderRowSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex flex-col gap-4 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 lg:flex-row lg:items-center"
    >
      <div className="min-w-0 flex-1 space-y-2 px-5 py-4">
        <div className="h-4 w-1/3 animate-pulse rounded-md bg-neutral-200" />
        <div className="h-3 w-1/4 animate-pulse rounded-md bg-neutral-200" />
        <div className="h-3 w-3/4 animate-pulse rounded-md bg-neutral-200" />
        <div className="h-3 w-1/2 animate-pulse rounded-md bg-neutral-200" />
      </div>
      <div className="space-y-3 px-5 pb-4 lg:w-64 lg:shrink-0 lg:px-5 lg:pb-0">
        <div className="h-5 w-24 animate-pulse rounded-md bg-neutral-200 lg:ml-auto" />
        <div className="h-9 animate-pulse rounded-lg bg-neutral-200" />
      </div>
    </Card>
  );
}

export default function CustomerOrdersPage() {
  const [page, setPage] = useState(1);
  const [detailsOrderId, setDetailsOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);

  const { data, isLoading, error, errorCode, refetch } = useCustomerOrders(
    page,
    ORDERS_PAGE_LIMIT
  );

  const orders: Order[] = data?.orders ?? [];
  const pagination = data?.pagination;
  const totalPages = pagination?.totalPages ?? 0;
  const totalOrders = pagination?.total ?? 0;
  const isUnavailable = errorCode === "NOT_FOUND";

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Customer
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          My Orders
        </h2>
        <p className="text-sm text-neutral-600">
          Review your order history, inspect details, and cancel eligible
          orders.
        </p>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title="Unable to load your orders"
          message={
            isUnavailable
              ? "The orders endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : isLoading ? (
        <>
          <p role="status" className="sr-only">
            Loading orders...
          </p>
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <OrderRowSkeleton key={index} />
            ))}
          </div>
        </>
      ) : orders.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <PackageOpen className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                No orders yet
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Orders you place will appear here so you can track their status
                and details.
              </p>
            </div>
            <Link
              href="/shop"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "mt-1 h-9 gap-2 rounded-lg border-neutral-200 bg-white px-4 text-sm font-medium"
              )}
            >
              Continue Shopping
            </Link>
          </div>
        </Card>
      ) : (
        <>
          <div className="space-y-3">
            {orders.map((order) => {
              const canCancel = isOrderCancellable(order.orderStatus);

              return (
                <Card
                  key={order._id}
                  className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-neutral-900">
                          {order.orderNumber}
                        </h3>
                        <OrderStatusBadge status={order.orderStatus} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>

                      <p className="text-xs font-medium text-neutral-500">
                        {formatOrderDate(order.createdAt)}
                      </p>

                      <ul className="space-y-0.5 text-sm text-neutral-600">
                        {order.items.map((item, index) => (
                          <li
                            key={`${item.productId}-${index}`}
                            className="truncate"
                          >
                            <span className="font-medium text-neutral-800">
                              {item.name}
                            </span>
                            <span className="text-neutral-500">
                              {" "}
                              × {item.quantity} {item.unit}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between lg:w-72 lg:flex-col lg:items-end">
                      <div className="space-y-0.5 lg:text-right">
                        <p className="text-base font-bold text-neutral-900">
                          {formatProductPrice(order.totalPayable)}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                        {canCancel ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setCancelTarget(order)}
                            aria-label={`Cancel order ${order.orderNumber}`}
                            className="h-9 gap-1.5 rounded-lg border-destructive/30 bg-white text-xs font-medium text-destructive hover:bg-destructive/5 hover:text-destructive"
                          >
                            <XCircle className="size-3.5" aria-hidden="true" />
                            Cancel Order
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailsOrderId(order._id)}
                          aria-label={`View details for order ${order.orderNumber}`}
                          className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Order Details
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-neutral-600">
                Page {pagination?.page ?? page} of {totalPages} ·{" "}
                {totalOrders} orders
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium"
                >
                  <ChevronLeft className="size-3.5" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium"
                >
                  Next
                  <ChevronRight className="size-3.5" aria-hidden="true" />
                </Button>
              </div>
            </div>
          ) : null}
        </>
      )}

      {detailsOrderId ? (
        <CustomerOrderDetailsDialog
          key={detailsOrderId}
          open
          orderId={detailsOrderId}
          onOpenChange={(open) => {
            if (!open) {
              setDetailsOrderId(null);
            }
          }}
          onRequestCancel={(order) => {
            setDetailsOrderId(null);
            setCancelTarget(order);
          }}
        />
      ) : null}

      <CancelOrderDialog
        open={cancelTarget !== null}
        order={cancelTarget}
        onOpenChange={(open) => {
          if (!open) {
            setCancelTarget(null);
          }
        }}
        onCancelled={() => {
          refetch();
        }}
      />
    </div>
  );
}
