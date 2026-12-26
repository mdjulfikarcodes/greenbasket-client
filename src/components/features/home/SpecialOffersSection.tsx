"use client";

import { Tag } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useSpecialOfferProducts } from "@/hooks/useCatalog";

import { HomeSectionState } from "./HomeSectionState";
import {
  SpecialOfferProductCard,
  SpecialOfferProductCardSkeleton,
} from "./SpecialOfferProductCard";

const SPECIAL_OFFERS_PRODUCTS_LIMIT = 100;
const SPECIAL_OFFERS_SKELETON_COUNT = 4;

export function SpecialOffersSection() {
  const {
    data: products,
    isLoading,
    error,
    refetch,
  } = useSpecialOfferProducts(SPECIAL_OFFERS_PRODUCTS_LIMIT);

  const items = products ?? [];

  return (
    <section
      aria-labelledby="home-special-offers-heading"
      className="mx-auto w-full max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-emerald-50 via-white to-lime-50/70 p-5 shadow-xs sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-primary/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-12 size-56 rounded-full bg-lime-200/25 blur-3xl"
        />

        <div className="relative max-w-2xl">
          <Badge
            variant="secondary"
            className="h-7 gap-1.5 rounded-full bg-primary/10 px-3 text-xs font-semibold text-primary"
          >
            <Tag className="size-3.5" />
            Limited-time savings
          </Badge>

          <h2
            id="home-special-offers-heading"
            className="mt-3 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl"
          >
            Special Offers
          </h2>
          <p className="mt-1 text-sm text-neutral-600 sm:text-base">
            Save on fresh groceries and everyday essentials while discounted
            prices last.
          </p>
        </div>

        <div className="relative mt-7">
          {isLoading ? (
            <>
              <p role="status" className="sr-only">
                Loading special offers...
              </p>
              <div
                aria-hidden="true"
                className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {Array.from({ length: SPECIAL_OFFERS_SKELETON_COUNT }).map(
                  (_, index) => (
                    <SpecialOfferProductCardSkeleton key={index} />
                  )
                )}
              </div>
            </>
          ) : error ? (
            <HomeSectionState
              variant="error"
              title="Unable to load special offers"
              message={error}
              onRetry={refetch}
            />
          ) : items.length === 0 ? (
            <HomeSectionState
              variant="empty"
              title="No special offers right now"
              message="Discounted grocery products will appear here as soon as offers become available."
            />
          ) : (
            <div className="grid auto-rows-fr grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((product) => (
                <SpecialOfferProductCard
                  key={product._id}
                  product={product}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}