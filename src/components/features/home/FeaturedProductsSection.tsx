"use client";

import Link from "next/link";
import { cn } from "cn";
import { ArrowRight } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { useFeaturedProducts } from "@/hooks/useCatalog";

import {
  HomeProductCard,
  HomeProductCardSkeleton,
} from "./HomeProductCard";
import { HomeSectionState } from "./HomeSectionState";

const FEATURED_PRODUCTS_LIMIT = 8;

export function FeaturedProductsSection() {
  const {
    data: products,
    isLoading,
    error,
    refetch,
  } = useFeaturedProducts(FEATURED_PRODUCTS_LIMIT);
  const items = products ?? [];

  return (
    <section
      aria-labelledby="home-featured-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="home-featured-heading"
            className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl"
          >
            Featured Products
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-neutral-600 sm:text-base">
            Fresh picks and everyday favorites from GreenBasket stores.
          </p>
        </div>

        <Link
          href="/shop"
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "h-9 w-fit shrink-0 gap-1.5 rounded-lg border-neutral-200 bg-white px-3.5 font-semibold text-neutral-700 hover:text-primary"
          )}
        >
          View All Products
          <ArrowRight className="size-3.5" />
        </Link>
      </div>

      <div className="mt-8">
        {isLoading ? (
          <>
            <p role="status" className="sr-only">
              Loading featured products...
            </p>
            <div
              aria-hidden="true"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {Array.from({ length: FEATURED_PRODUCTS_LIMIT }).map(
                (_, index) => (
                  <HomeProductCardSkeleton key={index} />
                )
              )}
            </div>
          </>
        ) : error ? (
          <HomeSectionState
            variant="error"
            title="Unable to load featured products"
            message={error}
            onRetry={refetch}
          />
        ) : items.length === 0 ? (
          <HomeSectionState
            variant="empty"
            title="No featured products available yet"
            message="Products will appear here as soon as they are added by GreenBasket stores."
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {items.map((product) => (
              <HomeProductCard key={product._id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
