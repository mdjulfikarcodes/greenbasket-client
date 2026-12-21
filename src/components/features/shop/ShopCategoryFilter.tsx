"use client";

import Link from "next/link";
import { cn } from "cn";
import { RefreshCw, SlidersHorizontal, TriangleAlert } from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import type { Category } from "@/types/catalog";

const CATEGORY_CHIP_SKELETON_COUNT = 5;

export interface ShopCategoryFilterProps {
  categories: Category[];
  activeCategoryId: string | null;
  getCategoryHref: (categoryId: string | null) => string;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

function getFilterChipClassName(isActive: boolean): string {
  return cn(
    buttonVariants({ variant: isActive ? "default" : "outline", size: "sm" }),
    "h-9 max-w-full rounded-full px-4 text-sm font-medium",
    isActive
      ? "shadow-xs"
      : "border-neutral-200 bg-white text-neutral-700 hover:bg-primary/5 hover:text-primary"
  );
}

export function ShopCategoryFilter({
  categories,
  activeCategoryId,
  getCategoryHref,
  isLoading,
  error,
  onRetry,
}: ShopCategoryFilterProps) {
  const isAllActive = activeCategoryId === null;
  const allProductsHref = getCategoryHref(null);

  return (
    <section
      aria-labelledby="shop-category-filter-heading"
      className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-neutral-200/80 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="shop-category-filter-heading"
          className="flex items-center gap-2 text-sm font-semibold text-neutral-900"
        >
          <SlidersHorizontal
            className="size-4 text-primary"
            aria-hidden="true"
          />
          Filter by Category
        </h2>

        {activeCategoryId ? (
          <Link
            href={allProductsHref}
            scroll={false}
            className="text-xs font-semibold text-primary underline-offset-4 transition-colors duration-200 hover:underline"
          >
            Clear category filter
          </Link>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Link
          href={allProductsHref}
          scroll={false}
          aria-current={isAllActive ? "page" : undefined}
          className={getFilterChipClassName(isAllActive)}
        >
          All Products
        </Link>

        {isLoading ? (
          <div
            aria-hidden="true"
            className="flex flex-wrap items-center gap-2"
          >
            {Array.from({ length: CATEGORY_CHIP_SKELETON_COUNT }).map(
              (_, index) => (
                <div
                  key={index}
                  className="h-9 w-24 animate-pulse rounded-full bg-neutral-200/80"
                />
              )
            )}
          </div>
        ) : error ? null : (
          categories.map((category) => {
            const isActive = activeCategoryId === category._id;

            return (
              <Link
                key={category._id}
                href={getCategoryHref(category._id)}
                scroll={false}
                aria-current={isActive ? "page" : undefined}
                className={getFilterChipClassName(isActive)}
              >
                <span className="truncate">{category.categoryName}</span>
              </Link>
            );
          })
        )}
      </div>

      {isLoading ? (
        <p role="status" className="sr-only">
          Loading categories...
        </p>
      ) : error ? (
        <div
          role="alert"
          className="mt-3 flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="flex items-start gap-2 text-neutral-700">
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <span>{error}</span>
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="h-8 w-fit shrink-0 gap-1.5 border-neutral-200 bg-white font-medium"
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Retry
          </Button>
        </div>
      ) : categories.length === 0 ? (
        <p className="mt-3 text-xs text-neutral-500">
          No categories available yet.
        </p>
      ) : null}
    </section>
  );
}
