"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import {
  ArrowLeft,
  ChevronRight,
  ImageOff,
  Loader2,
  Mail,
  MapPin,
  PackageSearch,
  Phone,
  RefreshCw,
  ShoppingCart,
  Store,
  Tag,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Toaster } from "@/components/ui/sonner";
import { useProduct } from "@/hooks/useCatalog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { getSession, useSession } from "@/lib/auth-client";
import {
  formatDiscountLabel,
  formatProductPrice,
  getProductDiscount,
} from "@/lib/products";
import { normalizeAppRole, type AppRole } from "@/lib/roles";
import { useCartContext } from "@/providers/CartProvider";
import { addCartItem } from "@/services/catalog";
import type { Product } from "@/types/catalog";

export function ProductDetailsSkeleton({
  statusText = "Loading product details...",
}: {
  statusText?: string;
}) {
  return (
    <main className="flex-1 bg-neutral-50/40">
      <p role="status" className="sr-only">
        {statusText}
      </p>
      <div
        aria-hidden="true"
        className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div className="h-4 w-40 animate-pulse rounded-md bg-neutral-200" />

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-10">
          <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-neutral-200 lg:aspect-square" />

          <div className="space-y-5">
            <div className="flex gap-2">
              <div className="h-6 w-24 animate-pulse rounded-full bg-neutral-200" />
              <div className="h-6 w-20 animate-pulse rounded-full bg-neutral-200" />
            </div>
            <div className="space-y-2.5">
              <div className="h-8 w-4/5 animate-pulse rounded-lg bg-neutral-200" />
              <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
            </div>
            <div className="space-y-4 rounded-2xl p-5 ring-1 ring-neutral-200/80">
              <div className="h-9 w-36 animate-pulse rounded-lg bg-neutral-200" />
              <div className="h-px bg-neutral-200/80" />
              <div className="grid grid-cols-2 gap-4">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="space-y-1.5">
                    <div className="h-3 w-20 animate-pulse rounded bg-neutral-200" />
                    <div className="h-4 w-24 animate-pulse rounded bg-neutral-200" />
                  </div>
                ))}
              </div>
            </div>
            <div className="h-11 w-full animate-pulse rounded-xl bg-neutral-200 sm:w-56" />
            <div className="space-y-2">
              <div className="h-4 w-28 animate-pulse rounded bg-neutral-200" />
              <div className="h-3.5 w-full animate-pulse rounded bg-neutral-200" />
              <div className="h-3.5 w-11/12 animate-pulse rounded bg-neutral-200" />
              <div className="h-3.5 w-3/5 animate-pulse rounded bg-neutral-200" />
            </div>
            <div className="h-36 w-full animate-pulse rounded-xl bg-neutral-200" />
          </div>
        </div>
      </div>
    </main>
  );
}

function ProductNotFound() {
  return (
    <main className="flex flex-1 items-center justify-center bg-neutral-50/40 px-4 py-14 sm:px-6 lg:px-8">
      <Card className="w-full max-w-lg border-0 bg-white py-0 text-center shadow-sm ring-1 ring-neutral-200/80">
        <div className="flex flex-col items-center gap-3 px-6 py-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <PackageSearch className="size-7" aria-hidden="true" />
          </span>
          <div className="space-y-1">
            <h1 className="text-xl font-bold tracking-tight text-neutral-900">
              Product not found
            </h1>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-neutral-600">
              The product you are looking for does not exist or is no longer
              available.
            </p>
          </div>
          <Link
            href="/"
            className={cn(
              buttonVariants({ variant: "default" }),
              "mt-2 h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
            )}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Home
          </Link>
        </div>
      </Card>
    </main>
  );
}

function ProductLoadError({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-12 sm:px-6 lg:px-8">
      <div
        role="alert"
        className="flex flex-col items-center gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center"
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <div className="space-y-1">
          <h1 className="text-lg font-semibold text-neutral-900">
            Unable to load product details
          </h1>
          <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-600">
            {message}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={onRetry}
          className="mt-1 h-9 gap-2 rounded-lg border-neutral-200 bg-white font-medium"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Retry
        </Button>
        <Link
          href="/"
          className="text-xs font-medium text-primary transition-colors duration-200 hover:underline"
        >
          Back to Home
        </Link>
      </div>
    </main>
  );
}

function ProductGalleryImage({
  src,
  alt,
  isInStock,
}: {
  src: string;
  alt: string;
  isInStock: boolean;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const normalizedSrc = src.trim();
  const showFallback = !normalizedSrc || failedSrc === normalizedSrc;

  return (
    <Card className="relative overflow-hidden border-0 bg-neutral-100 py-0 shadow-sm ring-1 ring-neutral-200/80">
      <div className="relative aspect-[4/3] w-full overflow-hidden lg:aspect-square">
        {showFallback ? (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <ImageOff className="size-10" aria-hidden="true" />
          </div>
        ) : (
          <Image
            src={normalizedSrc}
            alt={alt}
            fill
            unoptimized
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
            onError={() => setFailedSrc(normalizedSrc)}
          />
        )}

        <Badge
          variant={isInStock ? "default" : "destructive"}
          className="absolute top-3 left-3 h-6 rounded-full px-2.5 text-[11px] font-semibold shadow-xs"
        >
          {isInStock ? "In Stock" : "Out of Stock"}
        </Badge>
      </div>
    </Card>
  );
}

function ProductDetailsContent({
  productId,
  role,
}: {
  productId: string;
  role: AppRole | null;
}) {
  const { data: product, isLoading, error, errorCode, refetch } =
    useProduct(productId);
  const { applyCart } = useCartContext();
  const [isAddingToCart, setIsAddingToCart] = useState(false);

  if (isLoading) {
    return <ProductDetailsSkeleton />;
  }

  if (errorCode === "NOT_FOUND") {
    return <ProductNotFound />;
  }

  if (error || !product) {
    return (
      <ProductLoadError
        message={error ?? "Failed to load product details. Please try again."}
        onRetry={refetch}
      />
    );
  }

  return (
    <ProductDetailsView
      product={product}
      role={role}
      isAddingToCart={isAddingToCart}
      onAddToCart={async () => {
        if (isAddingToCart) {
          return;
        }

        if (role !== "NORMAL_USER") {
          toast.error("Only customer accounts can add products to the cart.");
          return;
        }

        if (product.stockQuantity <= 0) {
          return;
        }

        setIsAddingToCart(true);

        try {
          const updatedCart = await addCartItem(product._id, 1);
          applyCart(updatedCart);
          toast.success(`${product.productName} added to your cart.`);
        } catch (caughtError) {
          toast.error(
            getAuthErrorMessage(
              caughtError,
              "Failed to add the product to your cart. Please try again."
            )
          );
        } finally {
          setIsAddingToCart(false);
        }
      }}
    />
  );
}

function ProductDetailsView({
  product,
  role,
  isAddingToCart,
  onAddToCart,
}: {
  product: Product;
  role: AppRole | null;
  isAddingToCart: boolean;
  onAddToCart: () => void;
}) {
  const discount = getProductDiscount(product);
  const displayPrice = discount?.discountedPrice ?? product.regularPrice;
  const isInStock = product.stockQuantity > 0;
  const isCustomer = role === "NORMAL_USER";
  const canAddToCart = isCustomer && isInStock;
  const store = product.store;
  const categoryName = product.category?.categoryName?.trim() || null;
  const unitLabel = product.unit.trim() || "Not specified";
  const description = product.description.trim();
  const addToCartHintId =
    !isCustomer || !isInStock ? "add-to-cart-hint" : undefined;

  return (
    <main className="flex-1 bg-neutral-50/40">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-5 flex min-w-0 items-center gap-1.5 text-sm text-neutral-500"
        >
          <Link
            href="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md font-medium text-neutral-600 transition-colors duration-200 hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Home
          </Link>
          <ChevronRight
            className="size-3.5 shrink-0 text-neutral-300"
            aria-hidden="true"
          />
          <span
            aria-current="page"
            className="truncate font-medium text-neutral-900"
          >
            {product.productName}
          </span>
        </nav>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-10">
          <ProductGalleryImage
            src={product.imageUrl}
            alt={product.productName}
            isInStock={isInStock}
          />

          <div className="min-w-0 space-y-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="h-6 gap-1.5 rounded-full bg-primary/10 px-2.5 text-xs font-semibold text-primary"
                >
                  <Tag className="size-3" aria-hidden="true" />
                  {categoryName ?? "Uncategorized"}
                </Badge>
                {discount ? (
                  <Badge className="h-6 rounded-full px-2.5 text-[11px] font-bold tracking-wide">
                    {formatDiscountLabel(discount)}
                  </Badge>
                ) : null}
              </div>

              <h1 className="text-2xl font-bold tracking-tight break-words text-neutral-900 sm:text-3xl">
                {product.productName}
              </h1>

              <p className="flex flex-wrap items-center gap-1.5 text-sm text-neutral-600">
                <Store
                  className="size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>Sold by</span>
                <span className="font-semibold text-neutral-900">
                  {store?.storeName ?? "Store information unavailable"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200/80 sm:p-5">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="text-3xl font-bold tracking-tight text-primary">
                  {formatProductPrice(displayPrice)}
                </span>
                {discount ? (
                  <span className="text-base font-medium text-neutral-400 line-through">
                    {formatProductPrice(discount.regularPrice)}
                  </span>
                ) : null}
                {product.unit.trim() ? (
                  <span className="text-sm font-medium text-neutral-500">
                    / {product.unit}
                  </span>
                ) : null}
              </div>

              {discount ? (
                <p className="mt-1 text-xs font-medium text-emerald-700">
                  You save {formatProductPrice(discount.savings)} with this
                  offer
                </p>
              ) : null}

              <dl className="mt-4 grid gap-x-4 gap-y-3 border-t border-neutral-100 pt-4 text-sm sm:grid-cols-2">
                <div className="space-y-0.5">
                  <dt className="text-xs font-medium text-neutral-500">
                    Regular Price
                  </dt>
                  <dd className="font-semibold text-neutral-900">
                    {formatProductPrice(product.regularPrice)}
                  </dd>
                </div>

                <div className="space-y-0.5">
                  <dt className="text-xs font-medium text-neutral-500">
                    Discounted Price
                  </dt>
                  <dd className="font-semibold text-neutral-900">
                    {discount
                      ? formatProductPrice(discount.discountedPrice)
                      : "No discount"}
                  </dd>
                </div>

                <div className="space-y-0.5">
                  <dt className="text-xs font-medium text-neutral-500">
                    Unit
                  </dt>
                  <dd className="font-semibold text-neutral-900">
                    {unitLabel}
                  </dd>
                </div>

                <div className="space-y-0.5">
                  <dt className="text-xs font-medium text-neutral-500">
                    Stock Availability
                  </dt>
                  <dd
                    className={cn(
                      "font-semibold",
                      isInStock ? "text-emerald-700" : "text-destructive"
                    )}
                  >
                    {isInStock
                      ? `${product.stockQuantity} ${
                          product.stockQuantity === 1 ? "unit" : "units"
                        } available`
                      : "Out of stock"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="space-y-2">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <Button
                  type="button"
                  size="lg"
                  disabled={!canAddToCart || isAddingToCart}
                  aria-busy={isAddingToCart}
                  aria-describedby={addToCartHintId}
                  onClick={onAddToCart}
                  className="h-11 w-full gap-2 rounded-xl px-5 text-sm font-semibold shadow-xs sm:w-auto sm:min-w-48"
                >
                  {isAddingToCart ? (
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <ShoppingCart className="size-4" aria-hidden="true" />
                  )}
                  {isAddingToCart ? "Adding to Cart…" : "Add to Cart"}
                </Button>
              </div>

              {!isCustomer ? (
                <p
                  id="add-to-cart-hint"
                  className="text-xs font-medium text-neutral-500"
                >
                  Only Customer accounts can add products to the cart.
                </p>
              ) : !isInStock ? (
                <p
                  id="add-to-cart-hint"
                  className="text-xs font-medium text-destructive"
                >
                  This product is currently out of stock and cannot be added to
                  your cart.
                </p>
              ) : null}
            </div>

            <section aria-labelledby="product-description-heading" className="space-y-1.5">
              <h2
                id="product-description-heading"
                className="text-sm font-semibold tracking-tight text-neutral-900"
              >
                Description
              </h2>
              <p className="text-sm leading-relaxed whitespace-pre-line text-neutral-600">
                {description || "No description provided for this product."}
              </p>
            </section>

            {store ? (
              <section aria-labelledby="store-information-heading">
                <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
                  <div className="space-y-3 p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2
                        id="store-information-heading"
                        className="flex items-center gap-2 text-sm font-semibold tracking-tight text-neutral-900"
                      >
                        <Store
                          className="size-4 text-primary"
                          aria-hidden="true"
                        />
                        Store Information
                      </h2>
                      {typeof store.isActive === "boolean" ? (
                        <Badge
                          variant={store.isActive ? "default" : "destructive"}
                          className="h-5 rounded-full px-2.5 text-[10px] font-semibold"
                        >
                          {store.isActive ? "Active Store" : "Inactive Store"}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-neutral-900">
                        {store.storeName}
                      </p>
                      {store.description ? (
                        <p className="text-sm leading-relaxed text-neutral-600">
                          {store.description}
                        </p>
                      ) : null}
                    </div>

                    {store.address || store.contactNumber || store.email ? (
                      <ul className="space-y-1.5 border-t border-neutral-100 pt-3 text-sm text-neutral-600">
                        {store.address ? (
                          <li className="flex items-start gap-2">
                            <MapPin
                              className="mt-0.5 size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span>{store.address}</span>
                          </li>
                        ) : null}
                        {store.contactNumber ? (
                          <li className="flex items-start gap-2">
                            <Phone
                              className="mt-0.5 size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <a
                              href={`tel:${store.contactNumber}`}
                              className="transition-colors duration-200 hover:text-primary"
                            >
                              {store.contactNumber}
                            </a>
                          </li>
                        ) : null}
                        {store.email ? (
                          <li className="flex min-w-0 items-start gap-2">
                            <Mail
                              className="mt-0.5 size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <a
                              href={`mailto:${store.email}`}
                              className="break-all transition-colors duration-200 hover:text-primary"
                            >
                              {store.email}
                            </a>
                          </li>
                        ) : null}
                      </ul>
                    ) : null}
                  </div>
                </Card>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </main>
  );
}

export function ProductDetails({ productId }: { productId: string }) {
  const router = useRouter();
  const { data: session, isPending, refetch } = useSession();
  const user = session?.user;
  const isAuthenticated = Boolean(user);
  const role = normalizeAppRole(user?.role);
  const [authCheck, setAuthCheck] = useState<"idle" | "redirecting">("idle");

  useEffect(() => {
    if (isPending || isAuthenticated) {
      return;
    }

    let cancelled = false;
    const target = `/shop/${encodeURIComponent(productId)}`;

    getSession()
      .then(({ data }) => {
        if (cancelled) {
          return;
        }

        if (data?.user) {
          // The shared session atom can still be stale for a moment
          // right after signing in, so sync it before treating the
          // visitor as signed out.
          void refetch();
          return;
        }

        setAuthCheck("redirecting");
        router.replace(`/login?redirect=${encodeURIComponent(target)}`);
      })
      .catch(() => {
        if (cancelled) {
          return;
        }

        setAuthCheck("redirecting");
        router.replace(`/login?redirect=${encodeURIComponent(target)}`);
      });

    return () => {
      cancelled = true;
    };
  }, [isPending, isAuthenticated, productId, router, refetch]);

  const checkingSession =
    isPending || (!isAuthenticated && authCheck !== "redirecting");

  return (
    <>
      {checkingSession ? (
        <ProductDetailsSkeleton statusText="Checking your session..." />
      ) : !isAuthenticated ? (
        <ProductDetailsSkeleton statusText="Redirecting to login..." />
      ) : (
        <ProductDetailsContent productId={productId} role={role} />
      )}
      <Toaster position="top-right" />
    </>
  );
}
