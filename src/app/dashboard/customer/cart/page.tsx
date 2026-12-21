"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import {
  ImageOff,
  Loader2,
  Minus,
  Plus,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCart } from "@/hooks/useCatalog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { formatProductPrice } from "@/lib/products";
import { removeCartItem, updateCartItem } from "@/services/catalog";
import { useCartContext } from "@/providers/CartProvider";
import type { CartItem } from "@/types/catalog";

type CartActionType = "increase" | "decrease" | "remove";

interface PendingCartAction {
  productId: string;
  type: CartActionType;
}

function CartProductImage({ src, alt }: { src: string; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = src.trim();
  const showFallback = !normalizedSrc || failedSrc === normalizedSrc;

  return (
    <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200/80 sm:size-24">
      {showFallback ? (
        <ImageOff className="size-6" aria-hidden="true" />
      ) : (
        <Image
          src={normalizedSrc}
          alt={alt}
          width={96}
          height={96}
          unoptimized
          onError={() => setFailedSrc(normalizedSrc)}
          className="size-full object-cover"
        />
      )}
    </div>
  );
}

function CartPageSkeleton() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading cart...
      </p>
      <div
        aria-hidden="true"
        className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="min-w-0 space-y-3">
          {[1, 2, 3].map((row) => (
            <Card
              key={row}
              className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80"
            >
              <div className="space-y-4 p-4 sm:p-5">
                <div className="flex items-start gap-4">
                  <div className="size-20 shrink-0 animate-pulse rounded-xl bg-neutral-200 sm:size-24" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
                    <div className="h-3 w-1/3 animate-pulse rounded-md bg-neutral-200" />
                    <div className="h-3 w-1/4 animate-pulse rounded-md bg-neutral-200" />
                  </div>
                </div>
                <div className="flex flex-col gap-3 border-t border-neutral-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="h-9 w-36 animate-pulse rounded-lg bg-neutral-200" />
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-20 animate-pulse rounded-md bg-neutral-200" />
                    <div className="h-8 w-24 animate-pulse rounded-lg bg-neutral-200" />
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="space-y-4 p-5">
            <div className="h-4 w-1/2 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-3 w-3/4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-px bg-neutral-100" />
            <div className="h-4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-4 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-10 animate-pulse rounded-lg bg-neutral-200" />
          </div>
        </Card>
      </div>
    </>
  );
}

export default function CustomerCartPage() {
  const { data: cart, isLoading, error, errorCode, refetch, setData } =
    useCart();
  const { applyCart } = useCartContext();
  const [pendingAction, setPendingAction] = useState<PendingCartAction | null>(
    null
  );

  const items = cart?.items ?? [];
  const totalQuantity = cart?.totalQuantity ?? 0;
  const subtotal = cart?.subtotal ?? 0;
  const isMutating = pendingAction !== null;
  const isUnavailable = errorCode === "NOT_FOUND";

  async function handleUpdateQuantity(item: CartItem, nextQuantity: number) {
    if (pendingAction) {
      return;
    }

    if (nextQuantity < 1 || nextQuantity > item.stockQuantity) {
      return;
    }

    if (nextQuantity === item.quantity) {
      return;
    }

    setPendingAction({
      productId: item.productId,
      type: nextQuantity > item.quantity ? "increase" : "decrease",
    });

    try {
      const updatedCart = await updateCartItem(item.productId, nextQuantity);
      setData(updatedCart);
      applyCart(updatedCart);
    } catch (caughtError) {
      toast.error(
        getAuthErrorMessage(
          caughtError,
          "Failed to update the cart item quantity. Please try again."
        )
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function handleRemove(item: CartItem) {
    if (pendingAction) {
      return;
    }

    setPendingAction({ productId: item.productId, type: "remove" });

    try {
      const updatedCart = await removeCartItem(item.productId);
      setData(updatedCart);
      applyCart(updatedCart);
      toast.success(`${item.productName} removed from your cart.`);
    } catch (caughtError) {
      toast.error(
        getAuthErrorMessage(
          caughtError,
          "Failed to remove the cart item. Please try again."
        )
      );
    } finally {
      setPendingAction(null);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Customer
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          My Cart
        </h2>
        <p className="text-sm text-neutral-600">
          Review your selected products, update quantities, and proceed to
          checkout.
        </p>
      </div>

      {error ? (
        <DashboardApiNotice
          variant={isUnavailable ? "unavailable" : "error"}
          title="Unable to load your cart"
          message={
            isUnavailable
              ? "The cart endpoint was not found on the backend API. Check that the API is running and try again."
              : error
          }
          onRetry={refetch}
        />
      ) : isLoading ? (
        <CartPageSkeleton />
      ) : items.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShoppingCart className="size-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                Your cart is empty
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Products you add to your cart will appear here.
              </p>
            </div>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "mt-1 h-9 gap-2 rounded-lg border-neutral-200 bg-white px-4 text-sm font-medium"
              )}
            >
              <ShoppingCart className="size-4" aria-hidden="true" />
              Continue Shopping
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          <section aria-label="Cart items" className="min-w-0 space-y-3">
            {items.map((item) => {
              const isRowPending = pendingAction?.productId === item.productId;
              const isIncreasing =
                isRowPending && pendingAction?.type === "increase";
              const isDecreasing =
                isRowPending && pendingAction?.type === "decrease";
              const isRemoving =
                isRowPending && pendingAction?.type === "remove";
              const canDecrease = item.quantity > 1;
              const canIncrease = item.quantity < item.stockQuantity;
              const isOverStock = item.quantity > item.stockQuantity;

              return (
                <Card
                  key={item.productId}
                  aria-busy={isRowPending}
                  className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md"
                >
                  <div className="space-y-4 p-4 sm:p-5">
                    <div className="flex items-start gap-4">
                      <CartProductImage
                        src={item.imageUrl}
                        alt={item.productName}
                      />

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <h3 className="text-sm font-semibold break-words text-neutral-900 sm:text-base">
                          {item.productName}
                        </h3>
                        <p className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-neutral-500">
                          <Store
                            className="size-3.5 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.storeName}</span>
                        </p>
                        <p className="text-sm font-semibold text-neutral-900">
                          {formatProductPrice(item.unitPrice)}
                          {item.unit ? (
                            <span className="text-xs font-normal text-neutral-500">
                              {" "}
                              / {item.unit}
                            </span>
                          ) : null}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3 border-t border-neutral-100 pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-medium text-neutral-500">
                          Quantity
                        </span>
                        <div className="flex items-center gap-1 rounded-lg border border-neutral-200 bg-white p-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Decrease quantity for ${item.productName}`}
                            disabled={isMutating || !canDecrease}
                            onClick={() =>
                              handleUpdateQuantity(item, item.quantity - 1)
                            }
                            className="rounded-md text-neutral-700"
                          >
                            {isDecreasing ? (
                              <Loader2
                                className="size-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Minus
                                className="size-3.5"
                                aria-hidden="true"
                              />
                            )}
                          </Button>
                          <span
                            aria-live="polite"
                            className="min-w-8 px-1 text-center text-sm font-semibold text-neutral-900"
                          >
                            {item.quantity}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Increase quantity for ${item.productName}`}
                            disabled={isMutating || !canIncrease}
                            onClick={() =>
                              handleUpdateQuantity(item, item.quantity + 1)
                            }
                            className="rounded-md text-neutral-700"
                          >
                            {isIncreasing ? (
                              <Loader2
                                className="size-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Plus className="size-3.5" aria-hidden="true" />
                            )}
                          </Button>
                        </div>

                        {item.stockQuantity <= 0 ? (
                          <span className="text-xs font-medium text-destructive">
                            Out of stock
                          </span>
                        ) : isOverStock ? (
                          <span className="text-xs font-medium text-destructive">
                            Only {item.stockQuantity} in stock
                          </span>
                        ) : item.quantity >= item.stockQuantity ? (
                          <span className="text-xs text-neutral-500">
                            Max stock reached
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
                        <div className="text-right">
                          <p className="text-[10px] font-semibold tracking-wider text-neutral-400 uppercase">
                            Subtotal
                          </p>
                          <p className="text-sm font-bold text-neutral-900">
                            {formatProductPrice(item.subtotal)}
                          </p>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-label={`Remove ${item.productName} from cart`}
                          disabled={isMutating}
                          onClick={() => handleRemove(item)}
                          className="h-8 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive"
                        >
                          {isRemoving ? (
                            <Loader2
                              className="size-3.5 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <Trash2
                              className="size-3.5"
                              aria-hidden="true"
                            />
                          )}
                          {isRemoving ? "Removing…" : "Remove"}
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </section>

          <aside className="min-w-0 xl:sticky xl:top-24">
            <Card className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
              <div className="space-y-4 p-5">
                <div className="space-y-1">
                  <h3 className="text-base font-semibold text-neutral-900">
                    Order Summary
                  </h3>
                  <p className="text-xs text-neutral-500">
                    Totals update automatically from your cart.
                  </p>
                </div>

                <dl className="space-y-3 border-t border-neutral-100 pt-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-neutral-600">Total Quantity</dt>
                    <dd className="font-semibold text-neutral-900">
                      {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-neutral-600">Total Price</dt>
                    <dd className="text-lg font-bold text-neutral-900">
                      {formatProductPrice(subtotal)}
                    </dd>
                  </div>
                </dl>

                <Link
                  href="/dashboard/customer/checkout"
                  className={cn(
                    buttonVariants({ variant: "default" }),
                    "h-10 w-full gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
                  )}
                >
                  <ShoppingBag className="size-4" aria-hidden="true" />
                  Proceed to Checkout
                </Link>
              </div>
            </Card>
          </aside>
        </div>
      )}
    </div>
  );
}
