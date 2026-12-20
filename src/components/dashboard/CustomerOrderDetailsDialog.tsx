"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ImageOff, RefreshCw } from "lucide-react";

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
  isOrderCancellable,
  PAYMENT_METHOD_LABELS,
} from "@/lib/orders";
import { formatProductPrice } from "@/lib/products";
import { getCustomerOrder } from "@/services/catalog";
import type { Order, OrderItem } from "@/types/catalog";

export interface CustomerOrderDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  orderId: string;
  onRequestCancel: (order: Order) => void;
}

function OrderItemImage({ item }: { item: OrderItem }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = item.imageUrl.trim();
  const showFallback = !normalizedSrc || failedSrc === normalizedSrc;

  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200/80">
      {showFallback ? (
        <ImageOff className="size-4" aria-hidden="true" />
      ) : (
        <Image
          src={normalizedSrc}
          alt=""
          width={40}
          height={40}
          unoptimized
          onError={() => setFailedSrc(normalizedSrc)}
          className="size-full object-cover"
        />
      )}
    </span>
  );
}

export function CustomerOrderDetailsDialog({
  open,
  onOpenChange,
  orderId,
  onRequestCancel,
}: CustomerOrderDetailsDialogProps) {
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [requestToken, setRequestToken] = useState(0);

  useEffect(() => {
    if (!open || !orderId) {
      return;
    }

    let cancelled = false;

    getCustomerOrder(orderId)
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
    setIsLoading(true);
    setError(null);
    setRequestToken((current) => current + 1);
  }

  const canCancel = order ? isOrderCancellable(order.orderStatus) : false;
  const isLoadingOrder =
    isLoading || (order?._id !== orderId && !error);
  const isCancelled = order?.orderStatus === "CANCELLED";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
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
            <>
              <p role="status" className="sr-only">
                Loading order details...
              </p>
              <div aria-hidden="true" className="space-y-3 py-2">
                <div className="h-4 w-1/3 animate-pulse rounded-md bg-neutral-200" />
                <div className="h-20 animate-pulse rounded-xl bg-neutral-200" />
                <div className="h-20 animate-pulse rounded-xl bg-neutral-200" />
                <div className="h-4 w-2/3 animate-pulse rounded-md bg-neutral-200" />
              </div>
            </>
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
                <RefreshCw className="size-3.5" aria-hidden="true" />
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

              {!canCancel ? (
                <p className="rounded-lg bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-600 ring-1 ring-neutral-200/80">
                  {isCancelled
                    ? "This order has been cancelled."
                    : "This order can no longer be cancelled."}
                </p>
              ) : null}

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
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.productId}-${index}`}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      <OrderItemImage item={item} />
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

              <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="h-9 rounded-lg border-neutral-200 bg-white px-4 text-xs font-medium"
                >
                  Close
                </Button>
                {canCancel ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => onRequestCancel(order)}
                    className="h-9 rounded-lg px-4 text-xs font-semibold shadow-xs"
                  >
                    Cancel Order
                  </Button>
                ) : null}
              </div>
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
