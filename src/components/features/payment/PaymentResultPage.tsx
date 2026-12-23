"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "cn";
import {
  ArrowLeft,
  Ban,
  Clock3,
  ReceiptText,
  ShieldCheck,
  ShoppingBag,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  normalizeReturnTransactionId,
  PAYMENT_RESULT_CONTENT,
  type PaymentResultVariant,
} from "@/lib/payments";

const RESULT_STYLES: Record<
  PaymentResultVariant,
  { icon: LucideIcon; iconClassName: string }
> = {
  success: {
    icon: ReceiptText,
    iconClassName: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100",
  },
  failed: {
    icon: XCircle,
    iconClassName: "bg-red-50 text-red-600 ring-1 ring-red-100",
  },
  cancelled: {
    icon: Ban,
    iconClassName: "bg-neutral-100 text-neutral-600 ring-1 ring-neutral-200",
  },
  pending: {
    icon: Clock3,
    iconClassName: "bg-amber-50 text-amber-700 ring-1 ring-amber-100",
  },
};

export function PaymentResultSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading payment result...
      </p>
      <div
        aria-hidden="true"
        className="mx-auto w-full max-w-2xl space-y-6"
      >
        <div className="space-y-2">
          <div className="h-3 w-20 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-7 w-48 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-4 w-72 max-w-full animate-pulse rounded-md bg-neutral-200" />
        </div>
        <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-4 px-5 py-8 sm:px-8">
            <div className="size-14 animate-pulse rounded-2xl bg-neutral-200" />
            <div className="h-6 w-56 max-w-full animate-pulse rounded-md bg-neutral-200" />
            <div className="h-4 w-full max-w-md animate-pulse rounded-md bg-neutral-200" />
            <div className="h-4 w-4/5 max-w-md animate-pulse rounded-md bg-neutral-200" />
            <div className="h-20 w-full max-w-md animate-pulse rounded-xl bg-neutral-200" />
            <div className="h-10 w-full max-w-md animate-pulse rounded-lg bg-neutral-200" />
          </div>
        </Card>
      </div>
    </>
  );
}

export function PaymentResultPage({
  variant,
}: {
  variant: PaymentResultVariant;
}) {
  const searchParams = useSearchParams();
  const transactionId = normalizeReturnTransactionId(
    searchParams.get("transactionId")
  );
  const content = PAYMENT_RESULT_CONTENT[variant];
  const style = RESULT_STYLES[variant];
  const Icon = style.icon;

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Customer
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Payment Result
        </h2>
        <p className="text-sm text-neutral-600">
          Return information from your online payment checkout.
        </p>
      </div>

      <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
        <div className="flex flex-col items-center gap-4 px-5 py-8 text-center sm:px-8">
          <span
            className={cn(
              "flex size-14 shrink-0 items-center justify-center rounded-2xl",
              style.iconClassName
            )}
          >
            <Icon className="size-7" aria-hidden="true" />
          </span>

          <div className="space-y-2">
            <h3 className="text-xl font-bold tracking-tight text-neutral-900">
              {content.title}
            </h3>
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-neutral-600">
              {content.message}
            </p>
          </div>

          <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-neutral-50/70 px-4 py-3 text-left">
            <div className="flex items-start gap-2.5">
              <ShieldCheck
                className="mt-0.5 size-4 shrink-0 text-primary"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-neutral-800">
                  Payment status is owned by the backend
                </p>
                <p className="text-xs leading-relaxed text-neutral-600">
                  {content.guidance}
                </p>
              </div>
            </div>
          </div>

          {transactionId ? (
            <div className="w-full max-w-md rounded-xl border border-neutral-200 bg-white px-4 py-3 text-left">
              <p className="text-[11px] font-semibold tracking-wide text-neutral-500 uppercase">
                Transaction reference
              </p>
              <p className="mt-1 flex items-start gap-2 text-sm font-semibold break-all text-neutral-900">
                <ReceiptText
                  className="mt-0.5 size-4 shrink-0 text-neutral-400"
                  aria-hidden="true"
                />
                <span>{transactionId}</span>
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                Provided in the return link for reference only. It is not proof
                of payment.
              </p>
            </div>
          ) : (
            <p className="text-xs text-neutral-500">
              No valid transaction reference was included in the return link.
            </p>
          )}

          <div className="flex w-full flex-col gap-2 pt-1 sm:w-auto sm:flex-row">
            <Link
              href="/dashboard/customer/orders"
              className={cn(
                buttonVariants({ variant: "default" }),
                "h-10 gap-2 rounded-lg px-5 text-sm font-semibold shadow-xs"
              )}
            >
              <ShoppingBag className="size-4" aria-hidden="true" />
              View My Orders
            </Link>
            <Link
              href="/dashboard/customer"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 gap-2 rounded-lg border-neutral-200 bg-white px-5 text-sm font-medium"
              )}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Customer Dashboard
            </Link>
          </div>
        </div>
      </Card>

      <p className="text-center text-xs text-neutral-500">
        Payment status is never determined by this page URL or its query
        parameters.
      </p>
    </div>
  );
}
