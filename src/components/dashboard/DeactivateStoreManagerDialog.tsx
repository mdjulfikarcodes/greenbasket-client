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
import { deactivateStoreManager } from "@/services/catalog";
import type { StoreManagerProfile } from "@/types/catalog";

export interface DeactivateStoreManagerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  manager: StoreManagerProfile | null;
  onDeactivated: () => void;
}

export function DeactivateStoreManagerDialog({
  open,
  onOpenChange,
  manager,
  onDeactivated,
}: DeactivateStoreManagerDialogProps) {
  const [isDeactivating, setIsDeactivating] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (isDeactivating) {
      return;
    }
    onOpenChange(nextOpen);
  }

  async function handleDeactivate() {
    if (!manager || isDeactivating) {
      return;
    }

    setIsDeactivating(true);

    try {
      await deactivateStoreManager(manager._id);
      toast.success("Store manager account deactivated successfully.");
      onDeactivated();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to deactivate the store manager account. Please try again."
        )
      );
    } finally {
      setIsDeactivating(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <span className="flex size-11 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <TriangleAlert className="size-5" />
          </span>
          <DialogTitle>Deactivate Store Manager</DialogTitle>
          <DialogDescription>
            {manager ? (
              <>
                Are you sure you want to deactivate{" "}
                <span className="font-semibold text-neutral-900">
                  {manager.name}
                </span>{" "}
                ({manager.email})? This account will no longer be able to
                sign in, and its existing sessions will be revoked. You can
                reactivate it later.
              </>
            ) : (
              "Are you sure you want to deactivate this store manager account?"
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={isDeactivating}
            onClick={() => handleOpenChange(false)}
            className="h-10 rounded-lg px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeactivating || !manager}
            aria-busy={isDeactivating}
            onClick={handleDeactivate}
            className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
          >
            {isDeactivating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : null}
            {isDeactivating ? "Deactivating…" : "Deactivate Account"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
