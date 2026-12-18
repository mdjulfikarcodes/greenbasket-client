import Image from "next/image";
import { cn } from "cn";
import { ImageOff, Store } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatProductPrice, getProductDiscount } from "@/lib/products";
import type { Product } from "@/types/catalog";

export interface HomeProductCardProps {
  product: Product;
}

export function HomeProductCard({ product }: HomeProductCardProps) {
  const isInStock = product.stockQuantity > 0;
  const discount = getProductDiscount(product);
  const displayPrice = discount?.discountedPrice ?? product.regularPrice;

  return (
    <Card className="group flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.productName}
            fill
            unoptimized
            loading="lazy"
            sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-neutral-400">
            <ImageOff className="size-8" />
          </div>
        )}

        <Badge
          variant={isInStock ? "default" : "destructive"}
          className="absolute top-3 left-3 h-6 rounded-full px-2.5 text-[11px] font-semibold shadow-xs"
        >
          {isInStock ? "In Stock" : "Out of Stock"}
        </Badge>
      </div>

      <CardContent className="flex flex-1 flex-col gap-3 px-4 py-4">
        <div className="space-y-1.5">
          <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900">
            {product.productName}
          </h3>

          {product.store?.storeName ? (
            <p className="flex items-center gap-1.5 text-xs font-medium text-neutral-500">
              <Store className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{product.store.storeName}</span>
            </p>
          ) : null}
        </div>

        <div className="mt-auto space-y-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="text-base font-bold tracking-tight text-neutral-900">
              {formatProductPrice(displayPrice)}
            </span>

            {discount ? (
              <span className="text-xs font-medium text-neutral-400 line-through">
                {formatProductPrice(discount.regularPrice)}
              </span>
            ) : null}

            {product.unit ? (
              <span
                className={cn(
                  "text-xs font-medium",
                  isInStock ? "text-neutral-500" : "text-neutral-400"
                )}
              >
                / {product.unit}
              </span>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function HomeProductCardSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex h-full flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80"
    >
      <div className="aspect-[4/3] w-full animate-pulse bg-neutral-200/80" />
      <CardContent className="flex flex-1 flex-col gap-3 px-4 py-4">
        <div className="space-y-2">
          <div className="h-4 w-4/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-4 w-3/5 animate-pulse rounded-md bg-neutral-200" />
        </div>
        <div className="mt-auto space-y-2">
          <div className="h-3 w-1/2 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-5 w-2/5 animate-pulse rounded-md bg-neutral-200" />
        </div>
      </CardContent>
    </Card>
  );
}
