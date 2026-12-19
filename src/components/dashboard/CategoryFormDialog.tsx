"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { createCategory, updateCategory } from "@/services/catalog";
import type { Category } from "@/types/catalog";

export interface CategoryFormValues {
  categoryName: string;
  description: string;
  imageUrl: string;
}

export type CategoryFormField = keyof CategoryFormValues;
export type CategoryFormErrors = Partial<Record<CategoryFormField, string>>;

const EMPTY_VALUES: CategoryFormValues = {
  categoryName: "",
  description: "",
  imageUrl: "",
};

export function validateCategoryForm(
  values: CategoryFormValues
): CategoryFormErrors {
  const errors: CategoryFormErrors = {};

  const categoryName = values.categoryName.trim();
  if (!categoryName) {
    errors.categoryName = "Category name is required.";
  } else if (categoryName.length > 100) {
    errors.categoryName = "Category name must be at most 100 characters.";
  }

  const description = values.description.trim();
  if (!description) {
    errors.description = "Description is required.";
  } else if (description.length > 2000) {
    errors.description = "Description must be at most 2000 characters.";
  }

  const imageUrl = values.imageUrl.trim();
  if (!imageUrl) {
    errors.imageUrl = "Image URL is required.";
  } else if (imageUrl.length > 2048) {
    errors.imageUrl = "Image URL must be at most 2048 characters.";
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

  return errors;
}

export interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  category?: Category | null;
  onSaved: () => void;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  mode,
  category = null,
  onSaved,
}: CategoryFormDialogProps) {
  const [values, setValues] = useState<CategoryFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<CategoryFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  // Reset the form whenever the dialog transitions open, seeding edit
  // mode from the selected category.
  if (open && !wasOpen) {
    setWasOpen(true);
    setValues(
      mode === "edit" && category
        ? {
            categoryName: category.categoryName,
            description: category.description,
            imageUrl: category.imageUrl,
          }
        : EMPTY_VALUES
    );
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

  function updateField(field: CategoryFormField, value: string) {
    setValues((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) =>
      previous[field] ? { ...previous, [field]: undefined } : previous
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    const validationErrors = validateCategoryForm(values);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const input = {
      categoryName: values.categoryName.trim(),
      description: values.description.trim(),
      imageUrl: values.imageUrl.trim(),
    };

    setIsSaving(true);

    try {
      if (mode === "edit" && category) {
        await updateCategory(category._id, input);
        toast.success("Category updated successfully.");
      } else {
        await createCategory(input);
        toast.success("Category created successfully.");
      }

      onSaved();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          mode === "edit"
            ? "Failed to update the category. Please try again."
            : "Failed to create the category. Please try again."
        )
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isEdit = mode === "edit";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {isEdit ? "Edit Category" : "Add Category"}
            </DialogTitle>
            <DialogDescription>
              {isEdit
                ? "Update the grocery category details below."
                : "Create a new grocery category for the marketplace."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-6 pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="category-form-name" className="text-neutral-800">
                Category Name
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <Input
                id="category-form-name"
                type="text"
                autoComplete="off"
                maxLength={100}
                placeholder="e.g. Fresh Fruits"
                className="h-10"
                value={values.categoryName}
                disabled={isSaving}
                aria-invalid={Boolean(errors.categoryName)}
                aria-describedby={
                  errors.categoryName ? "category-form-name-error" : undefined
                }
                onChange={(event) =>
                  updateField("categoryName", event.target.value)
                }
              />
              {errors.categoryName ? (
                <p
                  id="category-form-name-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.categoryName}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="category-form-description"
                className="text-neutral-800"
              >
                Description
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <textarea
                id="category-form-description"
                rows={4}
                maxLength={2000}
                placeholder="Describe what belongs in this category."
                className="min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
                value={values.description}
                disabled={isSaving}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description
                    ? "category-form-description-error"
                    : undefined
                }
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
              />
              {errors.description ? (
                <p
                  id="category-form-description-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.description}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="category-form-image" className="text-neutral-800">
                Image URL
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <Input
                id="category-form-image"
                type="url"
                inputMode="url"
                maxLength={2048}
                placeholder="https://example.com/category.jpg"
                className="h-10"
                value={values.imageUrl}
                disabled={isSaving}
                aria-invalid={Boolean(errors.imageUrl)}
                aria-describedby={
                  errors.imageUrl ? "category-form-image-error" : undefined
                }
                onChange={(event) =>
                  updateField("imageUrl", event.target.value)
                }
              />
              {errors.imageUrl ? (
                <p
                  id="category-form-image-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.imageUrl}
                </p>
              ) : (
                <p className="text-xs text-neutral-500">
                  Paste a direct http(s) image URL for this category.
                </p>
              )}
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
              disabled={isSaving}
              aria-busy={isSaving}
              className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
              {isSaving
                ? isEdit
                  ? "Saving Changes…"
                  : "Adding Category…"
                : isEdit
                  ? "Save Changes"
                  : "Add Category"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
