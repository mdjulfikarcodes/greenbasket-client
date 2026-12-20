"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { cn } from "cn";
import {
  ChevronRight,
  Inbox,
  Leaf,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import { ShopCategoryFilter } from "@/components/features/shop/ShopCategoryFilter";
import {
  ShopProductCard,
  ShopProductCardSkeleton,
} from "@/components/features/shop/ShopProductCard";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useAllProducts, useCategories } from "@/hooks/useCatalog";

const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const PRODUCT_SKELETON_COUNT = 8;

function parseCategoryParam(value: string | null): string | null {
  const trimmedValue = value?.trim();

  if (!trimmedValue || !OBJECT_ID_PATTERN.test(trimmedValue)) {
    return null;
  }

  return trimmedValue;
}

function ShopCatalogState({
  variant,
  title,
  message,
  onRetry,
  action,
}: {
  variant: "empty" | "error";
  title: string;
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  const isError = variant === "error";
  const Icon = isError ? TriangleAlert : Inbox;

  return (
    <div
      role={isError ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-12 text-center",
        isError
          ? "border-destructive/30 bg-destructive/5"
          : "border-neutral-200 bg-white"
      )}
    >
      <span
        className={cn(
          "flex size-12 items-center justify-center rounded-2xl",
          isError
            ? "bg-destructive/10 text-destructive"
            : "bg-primary/10 text-primary"
        )}
      >
        <Icon className="size-6" aria-hidden="true" />
      </span>

      <div className="space-y-1">
        <p className="text-sm font-semibold text-neutral-900">{title}</p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-neutral-600">
          {message}
        </p>
      </div>

      {onRetry ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-1 gap-2 border-neutral-200 bg-white font-medium"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Retry
        </Button>
      ) : null}

      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

function ShopProducts({
  categoryId,
  categoryName,
}: {
  categoryId?: string;
  categoryName: string | null;
}) {
  const { data: products, isLoading, error, refetch } = useAllProducts(categoryId);
  const items = products ?? [];
  const resolvedCategoryName =
    categoryName ??
    products?.[0]?.category?.categoryName?.trim() ??
    null;
  const heading = categoryId
    ? resolvedCategoryName ?? "Filtered Products"
    : "All Products";
  const productCountLabel = `${items.length} ${
    items.length === 1 ? "product" : "products"
  }`;

  return (
    <section aria-labelledby="shop-products-heading" className="mt-8">
      <div className="flex flex-col gap-1">
        <h2
          id="shop-products-heading"
          className="text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl"
        >
          {heading}
        </h2>
        <p className="text-sm text-neutral-600">
          {isLoading
            ? "Loading products..."
            : categoryId && resolvedCategoryName
              ? `Showing ${productCountLabel} in ${resolvedCategoryName}`
              : `Showing ${productCountLabel}`}
        </p>
      </div>

      <div className="mt-6">
        {isLoading ? (
          <>
            <p role="status" className="sr-only">
              Loading products...
            </p>
            <div
              aria-hidden="true"
              className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: PRODUCT_SKELETON_COUNT }).map(
                (_, index) => (
                  <ShopProductCardSkeleton key={index} />
                )
              )}
            </div>
          </>
        ) : error ? (
          <ShopCatalogState
            variant="error"
            title="Unable to load products"
            message={error}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          <ShopCatalogState
            variant="empty"
            title="No products found"
            message={
              categoryId
                ? `No products are available${
                    resolvedCategoryName ? ` in ${resolvedCategoryName}` : ""
                  } yet. Try another category or view all products.`
                : "No products are available yet. Please check back soon."
            }
            action={
              categoryId ? (
                <Link
                  href="/shop"
                  scroll={false}
                  className={cn(
                    buttonVariants({ variant: "default", size: "sm" }),
                    "h-9 gap-2 rounded-lg px-4 font-semibold shadow-xs"
                  )}
                >
                  View All Products
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((product) => (
              <ShopProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ShopPageSkeleton({
  statusText = "Loading shop...",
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
        <div className="h-4 w-32 animate-pulse rounded-md bg-neutral-200" />
        <div className="mt-4 h-9 w-64 max-w-full animate-pulse rounded-lg bg-neutral-200" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded-md bg-neutral-200" />

        <div className="mt-8 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-neutral-200/80">
          <div className="h-4 w-40 animate-pulse rounded-md bg-neutral-200" />
          <div className="mt-3 flex flex-wrap gap-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div
                key={index}
                className="h-9 w-24 animate-pulse rounded-full bg-neutral-200/80"
              />
            ))}
          </div>
        </div>

        <div className="mt-8 h-7 w-44 animate-pulse rounded-lg bg-neutral-200" />
        <div className="mt-6 grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: PRODUCT_SKELETON_COUNT }).map((_, index) => (
            <ShopProductCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </main>
  );
}

export function ShopPageContent() {
  const searchParams = useSearchParams();
  const activeCategoryId = parseCategoryParam(searchParams.get("categoryId"));
  const {
    data: categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const categoryItems = categories ?? [];
  const activeCategory = activeCategoryId
    ? categoryItems.find((category) => category._id === activeCategoryId) ?? null
    : null;

  return (
    <main className="flex-1 bg-neutral-50/40">
      <section className="border-b border-emerald-900/5 bg-gradient-to-br from-emerald-50 via-white to-lime-50/70">
        <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 items-center gap-1.5 text-sm text-neutral-500"
          >
            <Link
              href="/"
              className="shrink-0 rounded-md font-medium text-neutral-600 transition-colors duration-200 hover:text-primary"
            >
              Home
            </Link>
            <ChevronRight
              className="size-3.5 shrink-0 text-neutral-300"
              aria-hidden="true"
            />
            <span
              aria-current="page"
              className="truncate font-medium text-neutral-900"
            >
              Shop
            </span>
          </nav>

          <div className="mt-5 max-w-2xl">
            <Badge
              variant="secondary"
              className="h-7 gap-1.5 rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary"
            >
              <Leaf className="size-3.5" aria-hidden="true" />
              Fresh groceries from GreenBasket stores
            </Badge>

            <h1 className="mt-3 text-3xl font-bold tracking-tight text-neutral-900 sm:text-4xl">
              Shop Fresh Groceries
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600 sm:text-base">
              Explore every available product from GreenBasket stores, filter by
              category, and view complete details before adding items to your
              cart.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <ShopCategoryFilter
          categories={categoryItems}
          activeCategoryId={activeCategoryId}
          isLoading={isCategoriesLoading}
          error={categoriesError}
          onRetry={refetchCategories}
        />

        <ShopProducts
          key={activeCategoryId ?? "all"}
          categoryId={activeCategoryId ?? undefined}
          categoryName={activeCategory?.categoryName ?? null}
        />
      </div>
    </main>
  );
}
