"use client";

import { useState } from "react";
import { Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { deleteProduct } from "@/services/catalog";
import type { Product } from "@/types/catalog";

export interface DeleteProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onDeleted: () => void;
}

export function DeleteProductDialog({
  open,
  onOpenChange,
  product,
  onDeleted,
}: DeleteProductDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (isDeleting) {
      return;
    }
    onOpenChange(nextOpen);
  }

  async function handleDelete() {
    if (!product || isDeleting) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteProduct(product._id);
      toast.success("Product deleted successfully.");
      onDeleted();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to delete the product. Please try again."
        )
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <TriangleAlert className="size-5" />
          </span>
          <DialogTitle>Delete Product</DialogTitle>
          <DialogDescription>
            {product ? (
              <>
                Are you sure you want to delete{" "}
                <span className="font-semibold text-neutral-900">
                  {product.productName}
                </span>
                ? This action cannot be undone.
              </>
            ) : (
              "Are you sure you want to delete this product?"
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeleting}
            onClick={() => handleOpenChange(false)}
            className="h-10 rounded-lg px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting || !product}
            aria-busy={isDeleting}
            onClick={handleDelete}
            className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
          >
            {isDeleting ? <Loader2 className="size-4 animate-spin" /> : null}
            {isDeleting ? "Deleting…" : "Delete Product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
