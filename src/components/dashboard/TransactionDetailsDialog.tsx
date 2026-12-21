"use client";

import { CreditCard, RefreshCw } from "lucide-react";

import { PaymentStatusBadge } from "@/components/dashboard/OrderBadges";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAdminTransaction } from "@/hooks/useCatalog";
import { formatOrderDate, PAYMENT_METHOD_LABELS } from "@/lib/orders";
import { formatProductPrice } from "@/lib/products";

export interface TransactionDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  transactionId: string;
}

function displayValue(value: string | null, fallback = "Not available") {
  const trimmed = value?.trim();
  return trimmed ? trimmed : fallback;
}

export function TransactionDetailsDialog({
  open,
  onOpenChange,
  transactionId,
}: TransactionDetailsDialogProps) {
  const { data: transaction, isLoading, error, refetch } =
    useAdminTransaction(transactionId);

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => onOpenChange(nextOpen)}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Transaction Details</DialogTitle>
          <DialogDescription>
            {transaction
              ? `Read-only payment record for ${
                  transaction.orderNumber
                    ? `order ${transaction.orderNumber}`
                    : "this transaction"
                }.`
              : "Read-only payment record for the selected transaction."}
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-6">
          {isLoading ? (
            <>
              <p role="status" className="sr-only">
                Loading transaction details...
              </p>
              <div aria-hidden="true" className="space-y-3 py-2">
                <div className="h-20 animate-pulse rounded-xl bg-neutral-200" />
                <div className="h-4 w-1/3 animate-pulse rounded-md bg-neutral-200" />
                <div className="h-32 animate-pulse rounded-xl bg-neutral-200" />
                <div className="h-9 w-24 animate-pulse rounded-lg bg-neutral-200 sm:ml-auto" />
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
                onClick={refetch}
                className="gap-2 border-neutral-200 bg-white"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Retry
              </Button>
            </div>
          ) : transaction ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-50 px-4 py-3 ring-1 ring-neutral-200/80">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <CreditCard className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-neutral-500">
                      Transaction Amount
                    </p>
                    <p className="text-xl font-bold text-neutral-900">
                      {formatProductPrice(transaction.amount)}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={transaction.paymentStatus} />
                  <span className="text-xs font-medium text-neutral-600">
                    {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                  </span>
                </div>
              </div>

              <dl className="grid gap-4 rounded-xl px-1 py-1 text-sm sm:grid-cols-2">
                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    Transaction ID
                  </dt>
                  <dd className="font-mono text-xs font-semibold break-all text-neutral-900">
                    {transaction.transactionId}
                  </dd>
                </div>

                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    Order Number
                  </dt>
                  <dd className="font-medium break-words text-neutral-900">
                    {displayValue(transaction.orderNumber)}
                  </dd>
                </div>

                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    Customer Name
                  </dt>
                  <dd className="font-medium break-words text-neutral-900">
                    {displayValue(transaction.customerName, "Unknown customer")}
                  </dd>
                </div>

                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    Customer Email
                  </dt>
                  <dd className="font-medium break-all text-neutral-900">
                    {displayValue(
                      transaction.customerEmail,
                      "Email unavailable"
                    )}
                  </dd>
                </div>

                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    Payment Method
                  </dt>
                  <dd className="font-medium text-neutral-900">
                    {PAYMENT_METHOD_LABELS[transaction.paymentMethod]}
                  </dd>
                </div>

                <div className="min-w-0 space-y-1">
                  <dt className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
                    Transaction Date
                  </dt>
                  <dd className="font-medium text-neutral-900">
                    {formatOrderDate(transaction.transactionTime)}
                  </dd>
                </div>
              </dl>

              <p className="rounded-lg bg-neutral-50 px-3 py-2 text-xs font-medium text-neutral-600 ring-1 ring-neutral-200/80">
                Transaction records are read-only and cannot be modified from
                this page.
              </p>

              <div className="flex flex-col-reverse gap-2 border-t border-neutral-100 pt-4 sm:flex-row sm:justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                  className="h-9 rounded-lg border-neutral-200 bg-white px-4 text-xs font-medium"
                >
                  Close
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
