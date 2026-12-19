"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cn } from "cn";
import { ImageOff, Package, Pencil, Plus, Trash2 } from "lucide-react";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { DeleteProductDialog } from "@/components/dashboard/DeleteProductDialog";
import { EditProductDialog } from "@/components/dashboard/EditProductDialog";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useProducts } from "@/hooks/useCatalog";
import { useSession } from "@/lib/auth-client";
import {
  formatProductPrice,
  getProductDiscount,
} from "@/lib/products";
import type { Product } from "@/types/catalog";

const PRODUCTS_LIMIT = 100;

function ProductRowSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex flex-col gap-4 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 px-5 py-4">
        <div className="size-14 shrink-0 animate-pulse rounded-xl bg-neutral-200" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-3/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-1/3 animate-pulse rounded-md bg-neutral-200" />
        </div>
      </div>
      <div className="flex gap-2 px-5 pb-4 sm:w-44 sm:justify-end sm:px-5 sm:pb-0">
        <div className="h-8 flex-1 animate-pulse rounded-lg bg-neutral-200 sm:w-20 sm:flex-none" />
        <div className="h-8 flex-1 animate-pulse rounded-lg bg-neutral-200 sm:w-20 sm:flex-none" />
      </div>
    </Card>
  );
}

export default function MyStoreProductsPage() {
  const { data: session } = useSession();
  const currentUserId = session?.user?.id;
  const {
    data: allProducts,
    isLoading,
    error,
    refetch,
  } = useProducts(PRODUCTS_LIMIT);

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const products = useMemo(() => {
    if (!currentUserId) {
      return [];
    }

    return (allProducts ?? []).filter(
      (product) => product.storeManagerId === currentUserId
    );
  }, [allProducts, currentUserId]);

  const isLoadingProducts = isLoading || !currentUserId;

  function openEditDialog(product: Product) {
    setSelectedProduct(product);
    setEditDialogOpen(true);
  }

  function openDeleteDialog(product: Product) {
    setSelectedProduct(product);
    setDeleteDialogOpen(true);
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Store Manager
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            My Store
          </h2>
          <p className="text-sm text-neutral-600">
            Products in your assigned store. Edit or remove them below.
          </p>
        </div>

        <Link
          href="/dashboard/store-manager/products/add"
          className={cn(
            buttonVariants({ variant: "default" }),
            "h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
          )}
        >
          <Plus className="size-4" />
          Add Product
        </Link>
      </div>

      {error ? (
        <DashboardApiNotice
          variant="error"
          title="Unable to load products"
          message={error}
          onRetry={refetch}
        />
      ) : null}

      {isLoadingProducts ? (
        <>
          <p role="status" className="sr-only">
            Loading products...
          </p>
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <ProductRowSkeleton key={index} />
            ))}
          </div>
        </>
      ) : error ? null : products.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Package className="size-5" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                No products yet
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Products you add to your assigned store will appear here.
              </p>
            </div>
            <Link
              href="/dashboard/store-manager/products/add"
              className={cn(
                buttonVariants({ variant: "default" }),
                "mt-1 h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
              )}
            >
              <Plus className="size-4" />
              Add Product
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {products.map((product) => {
            const discount = getProductDiscount(product);
            const isInStock = product.stockQuantity > 0;

            return (
              <Card
                key={product._id}
                className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md"
              >
                <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    {product.imageUrl ? (
                      <Image
                        src={product.imageUrl}
                        alt=""
                        width={56}
                        height={56}
                        unoptimized
                        className="size-14 shrink-0 rounded-xl object-cover ring-1 ring-neutral-200/80"
                      />
                    ) : (
                      <span className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200/80">
                        <ImageOff className="size-5" />
                      </span>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-neutral-900">
                          {product.productName}
                        </h3>
                        <Badge
                          variant={isInStock ? "secondary" : "destructive"}
                          className={cn(
                            "h-5 rounded-full px-2 text-[11px] font-semibold",
                            isInStock
                              ? "bg-primary/10 text-primary hover:bg-primary/10"
                              : undefined
                          )}
                        >
                          {isInStock ? "In Stock" : "Out of Stock"}
                        </Badge>
                      </div>

                      <p className="text-xs font-medium text-neutral-500">
                        {product.category?.categoryName ?? "Uncategorized"}
                        {product.unit ? ` · per ${product.unit}` : ""}
                      </p>

                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-sm font-bold text-neutral-900">
                          {formatProductPrice(
                            discount?.discountedPrice ??
                              product.regularPrice
                          )}
                        </span>
                        {discount ? (
                          <>
                            <span className="text-xs font-medium text-neutral-400 line-through">
                              {formatProductPrice(discount.regularPrice)}
                            </span>
                            <span className="text-xs font-semibold text-primary">
                              Save {formatProductPrice(discount.savings)}
                            </span>
                          </>
                        ) : null}
                        <span className="text-xs text-neutral-500">
                          Stock: {product.stockQuantity}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 gap-2 sm:w-44 sm:justify-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(product)}
                      aria-label={`Edit ${product.productName}`}
                      className="h-8 flex-1 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium sm:flex-none"
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openDeleteDialog(product)}
                      aria-label={`Delete ${product.productName}`}
                      className="h-8 flex-1 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive sm:flex-none"
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <EditProductDialog
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        product={selectedProduct}
        onUpdated={refetch}
      />

      <DeleteProductDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        product={selectedProduct}
        onDeleted={refetch}
      />
    </div>
  );
}
