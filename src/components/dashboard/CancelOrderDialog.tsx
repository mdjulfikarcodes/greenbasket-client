"use client";

import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { formatProductPrice } from "@/lib/products";
import { cancelCustomerOrder } from "@/services/catalog";
import type { Order } from "@/types/catalog";

export interface CancelOrderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: Order | null;
  onCancelled: (order: Order) => void;
}

export function CancelOrderDialog({
  open,
  onOpenChange,
  order,
  onCancelled,
}: CancelOrderDialogProps) {
  const [isCancelling, setIsCancelling] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (isCancelling) {
      return;
    }

    onOpenChange(nextOpen);
  }

  async function handleCancelOrder() {
    if (!order || isCancelling) {
      return;
    }

    setIsCancelling(true);

    try {
      const updatedOrder = await cancelCustomerOrder(order._id);
      toast.success("Order cancelled successfully.");
      onCancelled(updatedOrder);
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to cancel the order. Please try again."
        )
      );
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <TriangleAlert className="size-5" aria-hidden="true" />
          </span>
          <DialogTitle>Cancel Order</DialogTitle>
          <DialogDescription>
            {order ? (
              <>
                Are you sure you want to cancel order{" "}
                <span className="font-semibold text-neutral-900">
                  {order.orderNumber}
                </span>{" "}
                for{" "}
                <span className="font-semibold text-neutral-900">
                  {formatProductPrice(order.totalPayable)}
                </span>
                ? This action cannot be undone.
              </>
            ) : (
              "Are you sure you want to cancel this order? This action cannot be undone."
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isCancelling}
            onClick={() => handleOpenChange(false)}
            className="h-10 rounded-lg px-4"
          >
            Keep Order
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isCancelling || !order}
            aria-busy={isCancelling}
            onClick={handleCancelOrder}
            className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
          >
            {isCancelling ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : null}
            {isCancelling ? "Cancelling…" : "Cancel Order"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
