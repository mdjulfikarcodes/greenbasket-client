import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import type { OrderStatus, PaymentStatus } from "@/types/catalog";

const ORDER_STATUS_CLASSES: Record<OrderStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  CONFIRMED: "bg-sky-100 text-sky-800 hover:bg-sky-100",
  PROCESSING: "bg-violet-100 text-violet-800 hover:bg-violet-100",
  SHIPPED: "bg-indigo-100 text-indigo-800 hover:bg-indigo-100",
  DELIVERED: "bg-primary/10 text-primary hover:bg-primary/10",
  CANCELLED: "bg-red-100 text-red-700 hover:bg-red-100",
};

const PAYMENT_STATUS_CLASSES: Record<PaymentStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800 hover:bg-amber-100",
  PAID: "bg-primary/10 text-primary hover:bg-primary/10",
  FAILED: "bg-red-100 text-red-700 hover:bg-red-100",
  REFUNDED: "bg-neutral-100 text-neutral-600 hover:bg-neutral-100",
};

const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Payment Pending",
  PAID: "Paid",
  FAILED: "Payment Failed",
  REFUNDED: "Refunded",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-5 rounded-full px-2 text-[11px] font-semibold",
        ORDER_STATUS_CLASSES[status]
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "h-5 rounded-full px-2 text-[11px] font-semibold",
        PAYMENT_STATUS_CLASSES[status]
      )}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </Badge>
  );
}
