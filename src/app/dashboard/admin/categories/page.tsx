"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff, Pencil, Plus, Trash2 } from "lucide-react";

import { CategoryFormDialog } from "@/components/dashboard/CategoryFormDialog";
import { DeleteCategoryDialog } from "@/components/dashboard/DeleteCategoryDialog";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useCategories } from "@/hooks/useCatalog";
import type { Category } from "@/types/catalog";

function CategoryRowSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex flex-col gap-0 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 px-5 py-4">
        <div className="size-11 shrink-0 animate-pulse rounded-xl bg-neutral-200" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-4/5 animate-pulse rounded-md bg-neutral-200" />
        </div>
      </div>
      <div className="flex gap-2 px-5 pb-4 sm:w-44 sm:justify-end sm:px-5 sm:pb-0">
        <div className="h-8 flex-1 animate-pulse rounded-lg bg-neutral-200 sm:w-20 sm:flex-none" />
        <div className="h-8 flex-1 animate-pulse rounded-lg bg-neutral-200 sm:w-20 sm:flex-none" />
      </div>
    </Card>
  );
}

export default function AdminCategoriesPage() {
  const { data, isLoading, error, refetch } = useCategories();
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(
    null
  );
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const categories = data ?? [];

  function openCreateDialog() {
    setFormMode("create");
    setSelectedCategory(null);
    setFormDialogOpen(true);
  }

  function openEditDialog(category: Category) {
    setFormMode("edit");
    setSelectedCategory(category);
    setFormDialogOpen(true);
  }

  function openDeleteDialog(category: Category) {
    setSelectedCategory(category);
    setDeleteDialogOpen(true);
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Admin
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            Category Management
          </h2>
          <p className="text-sm text-neutral-600">
            Create, edit, and delete the grocery categories used across the
            marketplace.
          </p>
        </div>

        <Button
          type="button"
          onClick={openCreateDialog}
          className="h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
        >
          <Plus className="size-4" />
          Add Category
        </Button>
      </div>

      {error ? (
        <DashboardApiNotice
          variant="error"
          title="Unable to load categories"
          message={error}
          onRetry={refetch}
        />
      ) : null}

      {isLoading ? (
        <>
          <p role="status" className="sr-only">
            Loading categories...
          </p>
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <CategoryRowSkeleton key={index} />
            ))}
          </div>
        </>
      ) : error ? null : categories.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ImageOff className="size-5" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                No categories yet
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Grocery categories will appear here once they are created.
                Add your first category to get started.
              </p>
            </div>
            <Button
              type="button"
              onClick={openCreateDialog}
              className="mt-1 h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
            >
              <Plus className="size-4" />
              Add Category
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {categories.map((category) => (
            <Card
              key={category._id}
              className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md"
            >
              <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {category.imageUrl ? (
                    <Image
                      src={category.imageUrl}
                      alt=""
                      width={44}
                      height={44}
                      unoptimized
                      className="size-11 shrink-0 rounded-xl object-cover ring-1 ring-neutral-200/80"
                    />
                  ) : (
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-neutral-400 ring-1 ring-neutral-200/80">
                      <ImageOff className="size-5" />
                    </span>
                  )}
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="truncate text-sm font-semibold text-neutral-900">
                      {category.categoryName}
                    </h3>
                    <p className="line-clamp-2 text-sm text-neutral-600">
                      {category.description}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2 sm:w-44 sm:justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditDialog(category)}
                    aria-label={`Edit ${category.categoryName}`}
                    className="h-8 flex-1 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium sm:flex-none"
                  >
                    <Pencil className="size-3.5" />
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openDeleteDialog(category)}
                    aria-label={`Delete ${category.categoryName}`}
                    className="h-8 flex-1 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive sm:flex-none"
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CategoryFormDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        mode={formMode}
        category={selectedCategory}
        onSaved={refetch}
      />

      <DeleteCategoryDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        category={selectedCategory}
        onDeleted={refetch}
      />
    </div>
  );
}
