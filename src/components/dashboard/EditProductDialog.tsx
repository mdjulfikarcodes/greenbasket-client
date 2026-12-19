"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import {
  validateAddProductForm,
  type AddProductField,
  type AddProductFieldErrors,
  type AddProductFormValues,
} from "@/components/dashboard/AddProductForm";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCategories } from "@/hooks/useCatalog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { cn } from "cn";
import { updateProduct } from "@/services/catalog";
import type { Product } from "@/types/catalog";

export interface EditProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: Product | null;
  onUpdated: () => void;
}

const FIELD_IDS: Record<AddProductField, string> = {
  imageUrl: "edit-product-image-url",
  categoryId: "edit-product-category",
  productName: "edit-product-name",
  description: "edit-product-description",
  regularPrice: "edit-product-regular-price",
  discountedPrice: "edit-product-discount-price",
  unit: "edit-product-unit",
  stockQuantity: "edit-product-stock-quantity",
};

function productToFormValues(product: Product): AddProductFormValues {
  return {
    imageUrl: product.imageUrl,
    categoryId: product.categoryId,
    productName: product.productName,
    description: product.description,
    regularPrice: String(product.regularPrice),
    discountedPrice:
      product.discountedPrice !== undefined
        ? String(product.discountedPrice)
        : "",
    unit: product.unit,
    stockQuantity: String(product.stockQuantity),
  };
}

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

const textareaClassName =
  "min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

export function EditProductDialog({
  open,
  onOpenChange,
  product,
  onUpdated,
}: EditProductDialogProps) {
  const {
    data: categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const [values, setValues] = useState<AddProductFormValues>({
    imageUrl: "",
    categoryId: "",
    productName: "",
    description: "",
    regularPrice: "",
    discountedPrice: "",
    unit: "",
    stockQuantity: "",
  });
  const [errors, setErrors] = useState<AddProductFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open && !wasOpen) {
    setWasOpen(true);
    setValues(product ? productToFormValues(product) : values);
    setErrors({});
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isSaving) {
      return;
    }
    onOpenChange(nextOpen);
  }

  function updateField(field: AddProductField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous
    );
  }

  function fieldProps(field: AddProductField) {
    return {
      id: FIELD_IDS[field],
      disabled: isSaving,
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field]
        ? `${FIELD_IDS[field]}-error`
        : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!product || isSaving) {
      return;
    }

    const validationErrors = validateAddProductForm(values, categories);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const discountedPrice = values.discountedPrice.trim()
      ? Number(values.discountedPrice.trim())
      : undefined;

    setIsSaving(true);

    try {
      await updateProduct(product._id, {
        productName: values.productName.trim(),
        description: values.description.trim(),
        imageUrl: values.imageUrl.trim(),
        categoryId: values.categoryId.trim(),
        regularPrice: Number(values.regularPrice.trim()),
        ...(discountedPrice !== undefined ? { discountedPrice } : {}),
        unit: values.unit.trim(),
        stockQuantity: Number(values.stockQuantity.trim()),
      });

      toast.success("Product updated successfully.");
      onUpdated();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to update the product. Please check your details and try again."
        )
      );
    } finally {
      setIsSaving(false);
    }
  }

  const categoryOptions = categories ?? [];
  const categoriesUnavailable =
    isCategoriesLoading || Boolean(categoriesError);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>Edit Product</DialogTitle>
            <DialogDescription>
              Update the details for{" "}
              <span className="font-semibold text-neutral-900">
                {product?.productName ?? "this product"}
              </span>
              . The store cannot be changed here.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-6 pt-4">
            {categoriesError ? (
              <DashboardApiNotice
                variant="error"
                title="Unable to load categories"
                message={categoriesError}
                onRetry={refetchCategories}
              />
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor={FIELD_IDS.imageUrl} className="text-neutral-800">
                Product Image URL
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <Input
                {...fieldProps("imageUrl")}
                type="url"
                inputMode="url"
                placeholder="https://example.com/product.jpg"
                className="h-10"
                value={values.imageUrl}
                onChange={(event) =>
                  updateField("imageUrl", event.target.value)
                }
              />
              {errors.imageUrl ? (
                <p
                  id={`${FIELD_IDS.imageUrl}-error`}
                  className="text-xs font-medium text-destructive"
                >
                  {errors.imageUrl}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={FIELD_IDS.productName} className="text-neutral-800">
                  Product Name
                  <span aria-hidden="true" className="text-destructive"> *</span>
                </Label>
                <Input
                  {...fieldProps("productName")}
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. Organic Apples"
                  className="h-10"
                  value={values.productName}
                  onChange={(event) =>
                    updateField("productName", event.target.value)
                  }
                />
                {errors.productName ? (
                  <p
                    id={`${FIELD_IDS.productName}-error`}
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.productName}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={FIELD_IDS.categoryId} className="text-neutral-800">
                  Category
                  <span aria-hidden="true" className="text-destructive"> *</span>
                </Label>
                <select
                  {...fieldProps("categoryId")}
                  className={cn(selectClassName)}
                  value={values.categoryId}
                  disabled={isSaving || categoriesUnavailable}
                  onChange={(event) =>
                    updateField("categoryId", event.target.value)
                  }
                >
                  <option value="" disabled>
                    {isCategoriesLoading
                      ? "Loading categories…"
                      : categoriesError
                        ? "Categories unavailable"
                        : "Select a category"}
                  </option>
                  {categoryOptions.map((category) => (
                    <option key={category._id} value={category._id}>
                      {category.categoryName}
                    </option>
                  ))}
                </select>
                {errors.categoryId ? (
                  <p
                    id={`${FIELD_IDS.categoryId}-error`}
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.categoryId}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={FIELD_IDS.description} className="text-neutral-800">
                Description
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <textarea
                {...fieldProps("description")}
                rows={4}
                placeholder="Describe the product."
                className={textareaClassName}
                value={values.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
              />
              {errors.description ? (
                <p
                  id={`${FIELD_IDS.description}-error`}
                  className="text-xs font-medium text-destructive"
                >
                  {errors.description}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={FIELD_IDS.regularPrice} className="text-neutral-800">
                  Regular Price
                  <span aria-hidden="true" className="text-destructive"> *</span>
                </Label>
                <Input
                  {...fieldProps("regularPrice")}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="h-10"
                  value={values.regularPrice}
                  onChange={(event) =>
                    updateField("regularPrice", event.target.value)
                  }
                />
                {errors.regularPrice ? (
                  <p
                    id={`${FIELD_IDS.regularPrice}-error`}
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.regularPrice}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={FIELD_IDS.discountedPrice} className="text-neutral-800">
                  Discount Price
                </Label>
                <Input
                  {...fieldProps("discountedPrice")}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  placeholder="Leave empty for no discount"
                  className="h-10"
                  value={values.discountedPrice}
                  onChange={(event) =>
                    updateField("discountedPrice", event.target.value)
                  }
                />
                {errors.discountedPrice ? (
                  <p
                    id={`${FIELD_IDS.discountedPrice}-error`}
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.discountedPrice}
                  </p>
                ) : (
                  <p className="text-xs text-neutral-500">
                    Must be lower than the regular price. Clearing the field
                    keeps the existing discount unchanged.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={FIELD_IDS.unit} className="text-neutral-800">
                  Unit
                  <span aria-hidden="true" className="text-destructive"> *</span>
                </Label>
                <Input
                  {...fieldProps("unit")}
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. kg"
                  className="h-10"
                  value={values.unit}
                  onChange={(event) => updateField("unit", event.target.value)}
                />
                {errors.unit ? (
                  <p
                    id={`${FIELD_IDS.unit}-error`}
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.unit}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={FIELD_IDS.stockQuantity} className="text-neutral-800">
                  Stock Quantity
                  <span aria-hidden="true" className="text-destructive"> *</span>
                </Label>
                <Input
                  {...fieldProps("stockQuantity")}
                  type="number"
                  inputMode="numeric"
                  min="0"
                  step="1"
                  placeholder="0"
                  className="h-10"
                  value={values.stockQuantity}
                  onChange={(event) =>
                    updateField("stockQuantity", event.target.value)
                  }
                />
                {errors.stockQuantity ? (
                  <p
                    id={`${FIELD_IDS.stockQuantity}-error`}
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.stockQuantity}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => handleOpenChange(false)}
              className="h-10 rounded-lg px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving || categoriesUnavailable}
              aria-busy={isSaving}
              className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
              {isSaving ? "Saving Changes…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
