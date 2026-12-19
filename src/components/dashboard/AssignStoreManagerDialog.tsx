"use client";

import { useState, type FormEvent } from "react";
import { Loader2, UserCog } from "lucide-react";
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
import {
  ManagersLoadingRetry,
  StoreManagerSelect,
  type StoreManagerAssignmentInfo,
} from "@/components/dashboard/StoreManagerSelect";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { assignStoreManager } from "@/services/catalog";
import type { Store, StoreManagerProfile } from "@/types/catalog";

export interface AssignStoreManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  store: Store | null;
  managers: StoreManagerProfile[];
  managersLoading: boolean;
  managersError: string | null;
  onRetryManagers: () => void;
  assignmentsByManager?: Record<string, StoreManagerAssignmentInfo>;
  onAssigned: () => void;
}

export function AssignStoreManagerDialog({
  open,
  onOpenChange,
  store,
  managers,
  managersLoading,
  managersError,
  onRetryManagers,
  assignmentsByManager,
  onAssigned,
}: AssignStoreManagerDialogProps) {
  const [selectedManagerId, setSelectedManagerId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open && !wasOpen) {
    setWasOpen(true);
    setSelectedManagerId(store?.storeManagerId ?? "");
    setError(null);
  } else if (!open && wasOpen) {
    setWasOpen(false);
  }

  function handleOpenChange(nextOpen: boolean) {
    if (isSaving) {
      return;
    }
    onOpenChange(nextOpen);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!store || isSaving) {
      return;
    }

    const managerId = selectedManagerId.trim();
    if (!managerId) {
      setError("Select a store manager.");
      return;
    }

    const manager = managers.find((item) => item._id === managerId);
    if (!manager) {
      setError("Select a valid store manager.");
      return;
    }
    if (!manager.isActive && managerId !== store.storeManagerId) {
      setError("Select an active store manager account.");
      return;
    }

    setError(null);
    setIsSaving(true);

    try {
      await assignStoreManager(store._id, managerId);
      toast.success("Store manager assigned successfully.");
      onAssigned();
      onOpenChange(false);
    } catch (caughtError) {
      toast.error(
        getAuthErrorMessage(
          caughtError,
          "Failed to assign the store manager. Please try again."
        )
      );
    } finally {
      setIsSaving(false);
    }
  }

  const managersUnavailable = managersLoading || Boolean(managersError);
  const currentManager = store?.storeManager ?? null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>
              {store?.storeManagerId ? "Reassign Store Manager" : "Assign Store Manager"}
            </DialogTitle>
            <DialogDescription>
              {store ? (
                <>
                  Choose the Store Manager for{" "}
                  <span className="font-semibold text-neutral-900">
                    {store.storeName}
                  </span>
                  . Products already in this store will move to the new
                  manager.
                </>
              ) : (
                "Choose a Store Manager for this store."
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-6 pt-4">
            <div className="flex items-center gap-3 rounded-xl bg-neutral-50 px-4 py-3 ring-1 ring-neutral-200/80">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UserCog className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-neutral-500">
                  Current manager
                </p>
                {currentManager ? (
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {currentManager.name}
                    <span className="ml-2 font-normal text-neutral-500">
                      {currentManager.email}
                    </span>
                  </p>
                ) : (
                  <p className="text-sm font-medium text-neutral-600">
                    Unassigned
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <StoreManagerSelect
                id="assign-store-manager-select"
                label="Store Manager"
                managers={managers}
                value={selectedManagerId}
                onChange={(value) => {
                  setSelectedManagerId(value);
                  setError(null);
                }}
                disabled={isSaving || managersUnavailable}
                invalid={Boolean(error)}
                describedById={
                  error ? "assign-store-manager-select-error" : undefined
                }
                assignmentsByManager={assignmentsByManager}
                currentStoreId={store?._id ?? null}
                placeholder={
                  managersLoading
                    ? "Loading store managers…"
                    : managersError
                      ? "Store managers unavailable"
                      : "Select a store manager"
                }
              />
              {error ? (
                <p
                  id="assign-store-manager-select-error"
                  className="text-xs font-medium text-destructive"
                >
                  {error}
                </p>
              ) : !managersLoading && !managersError && managers.length === 0 ? (
                <p className="text-xs text-neutral-500">
                  No registered Store Manager accounts are available yet.
                </p>
              ) : null}
              <ManagersLoadingRetry
                isLoading={managersLoading}
                error={managersError}
                onRetry={onRetryManagers}
              />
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
              disabled={isSaving || managersUnavailable || !store}
              aria-busy={isSaving}
              className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
              {isSaving ? "Assigning…" : "Assign Store Manager"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
