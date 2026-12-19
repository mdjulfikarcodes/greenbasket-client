"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ImageOff, Loader2, RefreshCw } from "lucide-react";
import { toast } from "sonner";

import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/dashboard/OrderBadges";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import {
  formatOrderDate,
  getAllowedNextStatuses,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import { formatProductPrice } from "@/lib/products";
import {
  getStoreManagerOrder,
  updateStoreManagerOrderStatus,
} from "@/services/catalog";
import type { Order, OrderStatus } from "@/types/catalog";

export interface OrderDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string | null;
  onOrderUpdated: () => void;
}

export function OrderDetailsDialog({
  open,
  onOpenChange,
  orderId,
  onOrderUpdated,
}: OrderDetailsDialogProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestToken, setRequestToken] = useState(0);
  const [updatingStatus, setUpdatingStatus] = useState<OrderStatus | null>(
    null
  );

  useEffect(() => {
    if (!open || !orderId) {
      return;
    }

    let cancelled = false;

    getStoreManagerOrder(orderId)
      .then((fetched) => {
        if (!cancelled) {
          setOrder(fetched);
          setError(null);
        }
      })
      .catch((caughtError: unknown) => {
        if (!cancelled) {
          setError(
            getAuthErrorMessage(
              caughtError,
              "Failed to load the order details. Please try again."
            )
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open, orderId, requestToken]);

  function handleRetry() {
    setRequestToken((current) => current + 1);
  }

  async function handleStatusUpdate(nextStatus: OrderStatus) {
    if (!order || updatingStatus) {
      return;
    }

    setUpdatingStatus(nextStatus);

    try {
      const updated = await updateStoreManagerOrderStatus(
        order._id,
        nextStatus
      );
      setOrder(updated);
      toast.success("Order status updated successfully.");
      onOrderUpdated();
    } catch (caughtError) {
      toast.error(
        getAuthErrorMessage(
          caughtError,
          "Failed to update the order status. Please try again."
        )
      );
    } finally {
      setUpdatingStatus(null);
    }
  }

  const allowedNextStatuses = order
    ? getAllowedNextStatuses(order.orderStatus)
    : [];
  const isLoadingOrder =
    isLoading || (orderId !== null && order?._id !== orderId && !error);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (updatingStatus) {
          return;
        }
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {order ? `Order ${order.orderNumber}` : "Order Details"}
          </DialogTitle>
          <DialogDescription>
            {order
              ? `Placed on ${formatOrderDate(order.createdAt)}`
              : "Complete information for the selected order."}
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6">
          {isLoadingOrder ? (
            <div aria-hidden="true" className="space-y-3 py-2">
              <div className="h-4 w-1/3 animate-pulse rounded-md bg-neutral-200" />
              <div className="h-20 animate-pulse rounded-xl bg-neutral-200" />
              <div className="h-20 animate-pulse rounded-xl bg-neutral-200" />
              <div className="h-4 w-2/3 animate-pulse rounded-md bg-neutral-200" />
            </div>
          ) : error ? (
            <div className="space-y-3 py-4 text-center">
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleRetry}
                className="gap-2 border-neutral-200 bg-white"
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            </div>
          ) : order ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <OrderStatusBadge status={order.orderStatus} />
                <PaymentStatusBadge status={order.paymentStatus} />
                <span className="text-xs font-medium text-neutral-500">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </span>
              </div>

              <section className="space-y-1.5">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Delivery Information
                </h3>
                <div className="rounded-xl bg-neutral-50 px-4 py-3 text-sm ring-1 ring-neutral-200/80">
                  <p className="font-medium text-neutral-900">
                    {order.deliveryInfo.customerName}
                  </p>
                  <p className="text-neutral-600">
                    {order.deliveryInfo.contactNumber}
                  </p>
                  <p className="text-neutral-600">
                    {order.deliveryInfo.address}
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Ordered Products
                </h3>
                <div className="divide-y divide-neutral-100 rounded-xl ring-1 ring-neutral-200/80">
                  {order.items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt=""
                          width={40}
                          height={40}
                          unoptimized
                          className="size-10 shrink-0 rounded-lg object-cover ring-1 ring-neutral-200/80"
                        />
                      ) : (
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200/80">
                          <ImageOff className="size-4" />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-neutral-900">
                          {item.name}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {formatProductPrice(item.price)} / {item.unit} ×{" "}
                          {item.quantity}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-neutral-900">
                        {formatProductPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-1.5 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="font-medium text-neutral-900">
                    {formatProductPrice(order.subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">Discount</span>
                  <span className="font-medium text-neutral-900">
                    -{formatProductPrice(order.discount)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-neutral-600">Delivery Charge</span>
                  <span className="font-medium text-neutral-900">
                    {formatProductPrice(order.deliveryCharge)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-neutral-200 pt-2 text-base font-bold text-neutral-900">
                  <span>Total Payable</span>
                  <span>{formatProductPrice(order.totalPayable)}</span>
                </div>
              </section>

              <section className="space-y-2 border-t border-neutral-100 pt-4">
                <h3 className="text-sm font-semibold text-neutral-900">
                  Update Order Status
                </h3>
                {allowedNextStatuses.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {allowedNextStatuses.map((status) => {
                      const isUpdating = updatingStatus === status;

                      return (
                        <Button
                          key={status}
                          type="button"
                          size="sm"
                          variant={
                            status === "CANCELLED" ? "destructive" : "default"
                          }
                          disabled={updatingStatus !== null}
                          aria-busy={isUpdating}
                          onClick={() => handleStatusUpdate(status)}
                          className="h-9 gap-2 rounded-lg px-3 text-xs font-semibold shadow-xs"
                        >
                          {isUpdating ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : null}
                          Mark as {ORDER_STATUS_LABELS[status]}
                        </Button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-neutral-500">
                    This order is {ORDER_STATUS_LABELS[order.orderStatus].toLowerCase()} and
                    cannot be updated further.
                  </p>
                )}
              </section>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-neutral-500">
              No order selected.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
