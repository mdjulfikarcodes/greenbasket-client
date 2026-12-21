"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { cn } from "cn";
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  Leaf,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import { ShopCategoryFilter } from "@/components/features/shop/ShopCategoryFilter";
import { ShopFiltersPanel } from "@/components/features/shop/ShopFiltersPanel";
import {
  ShopProductCard,
  ShopProductCardSkeleton,
} from "@/components/features/shop/ShopProductCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCategories, useProductList } from "@/hooks/useCatalog";
import {
  buildShopSearchParams,
  DEFAULT_SHOP_QUERY,
  getShopHref,
  hasActiveShopFilters,
  parseShopQuery,
  SHOP_PAGE_LIMIT,
  type ShopQueryState,
} from "@/lib/shop";
import type { ProductAvailability, ProductSort } from "@/types/catalog";

const PRODUCT_SKELETON_COUNT = 8;

type PaginationItem = number | "ellipsis";

function getPaginationItems(
  currentPage: number,
  totalPages: number
): PaginationItem[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([
    1,
    totalPages,
    currentPage - 1,
    currentPage,
    currentPage + 1,
  ]);
  const sortedPages = Array.from(pages)
    .filter((page) => page >= 1 && page <= totalPages)
    .sort((left, right) => left - right);
  const items: PaginationItem[] = [];
  let previousPage = 0;

  for (const page of sortedPages) {
    if (previousPage > 0 && page - previousPage > 1) {
      items.push("ellipsis");
    }

    items.push(page);
    previousPage = page;
  }

  return items;
}

function ShopPagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) {
    return null;
  }

  const paginationItems = getPaginationItems(currentPage, totalPages);

  return (
    <nav
      aria-label="Product pagination"
      className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-neutral-200/80 pt-6 sm:flex-row"
    >
      <p aria-live="polite" className="text-sm font-medium text-neutral-600">
        Page {currentPage} of {totalPages}
      </p>

      <div className="flex max-w-full flex-wrap items-center justify-center gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(currentPage - 1)}
          className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700 hover:bg-primary/5 hover:text-primary"
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
          Previous
        </Button>

        {paginationItems.map((item, index) =>
          item === "ellipsis" ? (
            <span
              key={`ellipsis-${index}`}
              aria-hidden="true"
              className="px-1 text-sm font-medium text-neutral-400"
            >
              ...
            </span>
          ) : (
            <Button
              key={item}
              type="button"
              variant={item === currentPage ? "default" : "outline"}
              size="sm"
              aria-label={`Go to page ${item}`}
              aria-current={item === currentPage ? "page" : undefined}
              onClick={() => onPageChange(item)}
              className={cn(
                "h-9 min-w-9 rounded-lg px-0 text-sm font-semibold",
                item === currentPage
                  ? "shadow-xs"
                  : "border-neutral-200 bg-white text-neutral-700 hover:bg-primary/5 hover:text-primary"
              )}
            >
              {item}
            </Button>
          )
        )}

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(currentPage + 1)}
          className="h-9 gap-1.5 rounded-lg border-neutral-200 bg-white px-3 text-xs font-semibold text-neutral-700 hover:bg-primary/5 hover:text-primary"
        >
          Next
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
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
  query,
  categoryName,
  onPageChange,
  onClearFilters,
}: {
  query: ShopQueryState;
  categoryName: string | null;
  onPageChange: (page: number) => void;
  onClearFilters: () => void;
}) {
  const { data, isLoading, error, refetch } = useProductList({
    page: query.page,
    limit: SHOP_PAGE_LIMIT,
    categoryId: query.categoryId ?? undefined,
    search: query.search ?? undefined,
    minPrice: query.minPrice ?? undefined,
    maxPrice: query.maxPrice ?? undefined,
    availability: query.availability ?? undefined,
    sort: query.sort,
  });

  const items = data?.products ?? [];
  const pagination = data?.pagination;
  const currentPage = pagination?.page ?? query.page;
  const totalPages = pagination?.totalPages ?? 0;
  const totalProducts = pagination?.total ?? 0;
  const pageLimit = pagination?.limit ?? SHOP_PAGE_LIMIT;
  const resolvedCategoryName =
    categoryName ??
    data?.products[0]?.category?.categoryName?.trim() ??
    null;
  const isFiltered = hasActiveShopFilters(query);
  const heading = query.categoryId
    ? resolvedCategoryName ?? "Filtered Products"
    : query.search
      ? "Search Results"
      : isFiltered
        ? "Filtered Products"
        : "All Products";

  let statusMessage = "";

  if (isLoading) {
    statusMessage = "Loading products...";
  } else if (error) {
    statusMessage = "Product listing unavailable";
  } else if (totalProducts === 0) {
    statusMessage =
      query.categoryId && resolvedCategoryName
        ? `Showing 0 products in ${resolvedCategoryName}`
        : "Showing 0 products";
  } else if (items.length === 0) {
    statusMessage = `No products on page ${currentPage} of ${totalPages}`;
  } else {
    const firstItemNumber = (currentPage - 1) * pageLimit + 1;
    const lastItemNumber = Math.min(
      firstItemNumber + items.length - 1,
      totalProducts
    );
    const productLabel = totalProducts === 1 ? "product" : "products";
    const categoryLabel =
      query.categoryId && resolvedCategoryName
        ? ` in ${resolvedCategoryName}`
        : "";
    const searchLabel = query.search ? ` for "${query.search}"` : "";

    statusMessage = `Showing ${firstItemNumber}-${lastItemNumber} of ${totalProducts} ${productLabel}${categoryLabel}${searchLabel}`;
  }

  const isOutOfRangePage =
    !isLoading && !error && totalProducts > 0 && items.length === 0 && currentPage > 1;

  return (
    <section aria-labelledby="shop-products-heading" className="mt-8">
      <div className="flex flex-col gap-1">
        <h2
          id="shop-products-heading"
          className="text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl"
        >
          {heading}
        </h2>
        <p className="text-sm text-neutral-600">{statusMessage}</p>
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
            title={
              isOutOfRangePage ? "No products on this page" : "No products found"
            }
            message={
              isOutOfRangePage
                ? `There are no products on page ${currentPage} of ${totalPages}.`
                : isFiltered
                  ? query.categoryId && !query.search
                    ? `No products match your current filters${
                        resolvedCategoryName ? ` in ${resolvedCategoryName}` : ""
                      }. Try another category or clear filters.`
                    : "No products match your current search and filters. Try adjusting them or clear filters."
                  : "No products are available yet. Please check back soon."
            }
            action={
              isOutOfRangePage ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onPageChange(1)}
                  className="h-9 gap-2 rounded-lg px-4 font-semibold shadow-xs"
                >
                  Go to Page 1
                </Button>
              ) : isFiltered ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onClearFilters}
                  className="h-9 gap-2 rounded-lg border-neutral-200 bg-white px-4 font-semibold"
                >
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <>
            <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((product) => (
                <ShopProductCard key={product._id} product={product} />
              ))}
            </div>

            <ShopPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={onPageChange}
            />
          </>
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
          <div className="h-4 w-48 animate-pulse rounded-md bg-neutral-200" />
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
            <div className="h-10 animate-pulse rounded-lg bg-neutral-200/80 md:col-span-2 xl:col-span-5" />
            <div className="h-10 animate-pulse rounded-lg bg-neutral-200/80 xl:col-span-3" />
            <div className="h-10 animate-pulse rounded-lg bg-neutral-200/80 xl:col-span-4" />
            <div className="h-24 animate-pulse rounded-xl bg-neutral-200/70 md:col-span-2 xl:col-span-12" />
          </div>
        </div>

        <div className="mt-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-neutral-200/80">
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = parseShopQuery(searchParams);
  const {
    data: categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const categoryItems = categories ?? [];
  const activeCategory = query.categoryId
    ? categoryItems.find((category) => category._id === query.categoryId) ?? null
    : null;
  const productsKey = buildShopSearchParams(query).toString() || "default";

  function navigateToQuery(
    nextQuery: ShopQueryState,
    options?: { scroll?: boolean }
  ) {
    const nextHref = getShopHref(nextQuery);

    if (nextHref === getShopHref(query)) {
      return;
    }

    router.push(nextHref, { scroll: options?.scroll ?? false });
  }

  function updateQuery(
    patch: Partial<ShopQueryState>,
    options?: { scroll?: boolean }
  ) {
    navigateToQuery({ ...query, ...patch }, options);
  }

  function handleSearchChange(search: string | null) {
    updateQuery({ search, page: 1 });
  }

  function handlePriceChange(
    minPrice: number | null,
    maxPrice: number | null
  ) {
    updateQuery({ minPrice, maxPrice, page: 1 });
  }

  function handleAvailabilityChange(
    availability: ProductAvailability | null
  ) {
    updateQuery({ availability, page: 1 });
  }

  function handleSortChange(sort: ProductSort) {
    updateQuery({ sort, page: 1 });
  }

  function handlePageChange(page: number) {
    updateQuery({ page }, { scroll: true });
  }

  function handleClearFilters() {
    navigateToQuery(DEFAULT_SHOP_QUERY);
  }

  function getCategoryHref(categoryId: string | null) {
    return getShopHref({ ...query, categoryId, page: 1 });
  }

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
              Explore every available product from GreenBasket stores, search
              and filter by category, price, and availability, and view complete
              details before adding items to your cart.
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <ShopFiltersPanel
          query={query}
          onSearchChange={handleSearchChange}
          onPriceChange={handlePriceChange}
          onAvailabilityChange={handleAvailabilityChange}
          onSortChange={handleSortChange}
          onClearFilters={handleClearFilters}
        />

        <div className="mt-4">
          <ShopCategoryFilter
            categories={categoryItems}
            activeCategoryId={query.categoryId}
            getCategoryHref={getCategoryHref}
            isLoading={isCategoriesLoading}
            error={categoriesError}
            onRetry={refetchCategories}
          />
        </div>

        <ShopProducts
          key={productsKey}
          query={query}
          categoryName={activeCategory?.categoryName ?? null}
          onPageChange={handlePageChange}
          onClearFilters={handleClearFilters}
        />
      </div>
    </main>
  );
}
