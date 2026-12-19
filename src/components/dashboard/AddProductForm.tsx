"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCategories } from "@/hooks/useCatalog";
import { createProduct } from "@/services/catalog";
import type { Category } from "@/types/catalog";
import { getAuthErrorMessage } from "@/lib/auth-utils";

export interface AddProductFormValues {
  imageUrl: string;
  categoryId: string;
  productName: string;
  description: string;
  regularPrice: string;
  discountedPrice: string;
  unit: string;
  stockQuantity: string;
}

export type AddProductField = keyof AddProductFormValues;
export type AddProductFieldErrors = Partial<Record<AddProductField, string>>;

const EMPTY_VALUES: AddProductFormValues = {
  imageUrl: "",
  categoryId: "",
  productName: "",
  description: "",
  regularPrice: "",
  discountedPrice: "",
  unit: "",
  stockQuantity: "",
};

const FIELD_ORDER: AddProductField[] = [
  "imageUrl",
  "productName",
  "categoryId",
  "description",
  "regularPrice",
  "discountedPrice",
  "unit",
  "stockQuantity",
];

const FIELD_IDS: Record<AddProductField, string> = {
  imageUrl: "add-product-image-url",
  categoryId: "add-product-category",
  productName: "add-product-name",
  description: "add-product-description",
  regularPrice: "add-product-regular-price",
  discountedPrice: "add-product-discount-price",
  unit: "add-product-unit",
  stockQuantity: "add-product-stock-quantity",
};

function parseFiniteNumber(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateAddProductForm(
  values: AddProductFormValues,
  categories: Category[] | null
): AddProductFieldErrors {
  const errors: AddProductFieldErrors = {};

  const imageUrl = values.imageUrl.trim();
  if (!imageUrl) {
    errors.imageUrl = "Product image URL is required.";
  } else if (imageUrl.length > 2048) {
    errors.imageUrl = "Product image URL must be at most 2048 characters.";
  } else {
    try {
      const parsedUrl = new URL(imageUrl);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        errors.imageUrl = "Enter a valid http(s) image URL.";
      }
    } catch {
      errors.imageUrl = "Enter a valid http(s) image URL.";
    }
  }

  const categoryId = values.categoryId.trim();
  if (!categoryId) {
    errors.categoryId = "Select a category.";
  } else if (
    categories !== null &&
    !categories.some((category) => category._id === categoryId)
  ) {
    errors.categoryId = "Select a valid category.";
  }

  const productName = values.productName.trim();
  if (!productName) {
    errors.productName = "Product name is required.";
  } else if (productName.length > 150) {
    errors.productName = "Product name must be at most 150 characters.";
  }

  const description = values.description.trim();
  if (!description) {
    errors.description = "Description is required.";
  } else if (description.length > 5000) {
    errors.description = "Description must be at most 5000 characters.";
  }

  const regularPrice = parseFiniteNumber(values.regularPrice);
  if (!values.regularPrice.trim()) {
    errors.regularPrice = "Regular price is required.";
  } else if (regularPrice === null) {
    errors.regularPrice = "Enter a valid regular price.";
  } else if (regularPrice <= 0) {
    errors.regularPrice = "Regular price must be greater than 0.";
  }

  if (values.discountedPrice.trim()) {
    const discountedPrice = parseFiniteNumber(values.discountedPrice);
    if (discountedPrice === null) {
      errors.discountedPrice = "Enter a valid discount price.";
    } else if (discountedPrice <= 0) {
      errors.discountedPrice = "Discount price must be greater than 0.";
    } else if (regularPrice !== null && discountedPrice >= regularPrice) {
      errors.discountedPrice =
        "Discount price must be lower than regular price.";
    }
  }

  const unit = values.unit.trim();
  if (!unit) {
    errors.unit = "Unit is required.";
  } else if (unit.length > 50) {
    errors.unit = "Unit must be at most 50 characters.";
  }

  const stockQuantity = parseFiniteNumber(values.stockQuantity);
  if (!values.stockQuantity.trim()) {
    errors.stockQuantity = "Stock quantity is required.";
  } else if (
    stockQuantity === null ||
    !Number.isInteger(stockQuantity) ||
    stockQuantity < 0
  ) {
    errors.stockQuantity =
      "Stock quantity must be a non-negative whole number.";
  }

  return errors;
}

function Field({
  id,
  label,
  required = false,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-neutral-800">
        {label}
        {required ? <span aria-hidden="true" className="text-destructive"> *</span> : null}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-neutral-500">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

const textareaClassName =
  "min-h-28 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

export function AddProductForm() {
  const router = useRouter();
  const {
    data: categories,
    isLoading: isCategoriesLoading,
    error: categoriesError,
    refetch: refetchCategories,
  } = useCategories();
  const [values, setValues] = useState<AddProductFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<AddProductFieldErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const categoryOptions = categories ?? [];
  const categoriesUnavailable = Boolean(categoriesError);
  const isSubmitDisabled =
    isSubmitting || isCategoriesLoading || categoriesUnavailable;

  function updateField(field: AddProductField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous
    );
  }

  function fieldProps(field: AddProductField) {
    return {
      id: FIELD_IDS[field],
      disabled: isSubmitting,
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field]
        ? `${FIELD_IDS[field]}-error`
        : undefined,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateAddProductForm(values, categories);
    setErrors(validationErrors);

    const firstInvalidField = FIELD_ORDER.find(
      (field) => validationErrors[field]
    );
    if (firstInvalidField) {
      document.getElementById(FIELD_IDS[firstInvalidField])?.focus();
      return;
    }

    const discountedPrice = values.discountedPrice.trim()
      ? (parseFiniteNumber(values.discountedPrice) as number)
      : undefined;

    setIsSubmitting(true);

    try {
      await createProduct({
        productName: values.productName.trim(),
        description: values.description.trim(),
        imageUrl: values.imageUrl.trim(),
        categoryId: values.categoryId.trim(),
        regularPrice: parseFiniteNumber(values.regularPrice) as number,
        ...(discountedPrice !== undefined ? { discountedPrice } : {}),
        unit: values.unit.trim(),
        stockQuantity: parseFiniteNumber(values.stockQuantity) as number,
      });

      toast.success("Product created successfully.");
      router.push("/dashboard/store-manager/products");
      router.refresh();
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to create the product. Please check your details and try again."
        )
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
      <CardContent className="p-5 sm:p-6">
        {categoriesError ? (
          <div className="mb-6">
            <DashboardApiNotice
              variant="error"
              title="Unable to load categories"
              message={categoriesError}
              onRetry={refetchCategories}
            />
          </div>
        ) : null}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Field
            id={FIELD_IDS.imageUrl}
            label="Product Image URL"
            required
            hint="Paste a direct http(s) image URL for this product."
            error={errors.imageUrl}
          >
            <Input
              {...fieldProps("imageUrl")}
              type="url"
              inputMode="url"
              placeholder="https://example.com/product.jpg"
              className="h-10"
              value={values.imageUrl}
              onChange={(event) => updateField("imageUrl", event.target.value)}
            />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              id={FIELD_IDS.productName}
              label="Product Name"
              required
              error={errors.productName}
            >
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
            </Field>

            <Field
              id={FIELD_IDS.categoryId}
              label="Category"
              required
              hint={
                !isCategoriesLoading && !categoriesError && categoryOptions.length === 0
                  ? "No categories are available yet. A category must exist before creating a product."
                  : undefined
              }
              error={errors.categoryId}
            >
              <select
                {...fieldProps("categoryId")}
                className={cn(selectClassName)}
                value={values.categoryId}
                disabled={isSubmitting || isCategoriesLoading || categoriesUnavailable}
                onChange={(event) =>
                  updateField("categoryId", event.target.value)
                }
              >
                <option value="" disabled>
                  {isCategoriesLoading
                    ? "Loading categories…"
                    : categoriesUnavailable
                      ? "Categories unavailable"
                      : "Select a category"}
                </option>
                {categoryOptions.map((category) => (
                  <option key={category._id} value={category._id}>
                    {category.categoryName}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field
            id={FIELD_IDS.description}
            label="Description"
            required
            error={errors.description}
          >
            <textarea
              {...fieldProps("description")}
              rows={4}
              placeholder="Describe the product, its condition, and any important details."
              className={textareaClassName}
              value={values.description}
              onChange={(event) =>
                updateField("description", event.target.value)
              }
            />
          </Field>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field
              id={FIELD_IDS.regularPrice}
              label="Regular Price"
              required
              error={errors.regularPrice}
            >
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
            </Field>

            <Field
              id={FIELD_IDS.discountedPrice}
              label="Discount Price"
              hint="Optional. Must be lower than the regular price."
              error={errors.discountedPrice}
            >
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
            </Field>

            <Field
              id={FIELD_IDS.unit}
              label="Unit"
              required
              hint="How this product is sold, e.g. kg, piece, or liter."
              error={errors.unit}
            >
              <Input
                {...fieldProps("unit")}
                type="text"
                autoComplete="off"
                placeholder="e.g. kg"
                className="h-10"
                value={values.unit}
                onChange={(event) => updateField("unit", event.target.value)}
              />
            </Field>

            <Field
              id={FIELD_IDS.stockQuantity}
              label="Stock Quantity"
              required
              error={errors.stockQuantity}
            >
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
            </Field>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 pt-5 sm:flex-row sm:justify-end">
            <Link
              href="/dashboard/store-manager"
              aria-disabled={isSubmitting}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-10 rounded-lg px-4 text-sm font-medium",
                isSubmitting && "pointer-events-none opacity-50"
              )}
            >
              Cancel
            </Link>
            <Button
              type="submit"
              disabled={isSubmitDisabled}
              aria-busy={isSubmitting}
              className="h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
            >
              {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
              {isSubmitting ? "Adding Product…" : "Add Product"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
