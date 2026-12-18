import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { ArrowRight, ImageOff, Percent, Store } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  formatDiscountLabel,
  formatProductPrice,
  getProductDiscount,
} from "@/lib/products";
import type { Product } from "@/types/catalog";

const SPECIAL_OFFER_SHOP_HREF = "/shop";

export interface SpecialOfferProductCardProps {
  product: Product;
}

export function SpecialOfferProductCard({
  product,
}: SpecialOfferProductCardProps) {
  const discount = getProductDiscount(product);

  if (!discount) {
    return null;
  }

  const isInStock = product.stockQuantity > 0;
  const discountLabel = formatDiscountLabel(discount);

  return (
    <Card className="group/offer flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-emerald-900/10 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-lg hover:ring-primary/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.productName}
            fill
            unoptimized
            loading="lazy"
            sizes="(min-width: 1280px) 22vw, (min-width: 1024px) 28vw, (min-width: 640px) 42vw, 86vw"
            className="object-cover transition-transform duration-500 ease-out group-hover/offer:scale-[1.04] motion-reduce:transition-none"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <ImageOff className="size-8" />
          </div>
        )}

        <Badge className="absolute top-3 left-3 h-6 gap-1 rounded-full bg-primary px-2.5 text-[11px] font-bold tracking-wide text-primary-foreground shadow-sm">
          <Percent className="size-3" />
          {discountLabel}
        </Badge>

        <Badge
          variant={isInStock ? "secondary" : "destructive"}
          className={cn(
            "absolute top-3 right-3 h-6 rounded-full px-2.5 text-[11px] font-semibold shadow-xs",
            isInStock
              ? "bg-white/95 text-emerald-800 ring-1 ring-emerald-200 hover:bg-white/95"
              : "bg-red-600 text-white"
          )}
        >
          {isInStock ? "In Stock" : "Out of Stock"}
        </Badge>
      </div>

      <CardContent className="flex flex-1 flex-col gap-3 px-4 py-4 sm:px-5">
        <div className="space-y-1.5">
          <h3 className="line-clamp-2 min-h-11 text-sm font-semibold leading-snug text-neutral-900 sm:text-base">
            {product.productName}
          </h3>

          {product.store?.storeName ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
              <Store className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{product.store.storeName}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto space-y-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-xl font-bold tracking-tight text-primary">
                {formatProductPrice(discount.discountedPrice)}
              </span>
              <span className="text-sm font-medium text-neutral-400 line-through">
                {formatProductPrice(discount.regularPrice)}
              </span>
              {product.unit ? (
                <span className="text-xs font-medium text-neutral-500">
                  / {product.unit}
                </span>
              ) : null}
            </div>

            <p className="text-xs font-medium text-neutral-600">
              You save {formatProductPrice(discount.savings)} with this offer
            </p>
          </div>

          <Link
            href={SPECIAL_OFFER_SHOP_HREF}
            className={cn(
              buttonVariants({ size: "default" }),
              "group/cta h-10 w-full gap-2 rounded-xl text-sm font-semibold shadow-xs"
            )}
          >
            Shop Now
            <ArrowRight className="size-4 transition-transform duration-200 group-hover/cta:translate-x-0.5 motion-reduce:transition-none" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

export function SpecialOfferProductCardSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-emerald-900/10"
    >
      <div className="aspect-[4/3] w-full animate-pulse bg-neutral-200/80" />
      <CardContent className="flex flex-1 flex-col gap-3 px-4 py-4 sm:px-5">
        <div className="space-y-2">
          <div className="h-4 w-4/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-4 w-3/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-1/2 animate-pulse rounded-md bg-neutral-200" />
        </div>
        <div className="mt-auto space-y-3">
          <div className="h-6 w-2/3 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-10 w-full animate-pulse rounded-xl bg-neutral-200" />
        </div>
      </CardContent>
    </Card>
  );
}
