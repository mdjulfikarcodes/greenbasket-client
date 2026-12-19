"use client";

import { useMemo, useState } from "react";
import { cn } from "cn";
import { Loader2, Power, Store as StoreIcon, UserCog } from "lucide-react";
import { toast } from "sonner";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { DeactivateStoreManagerDialog } from "@/components/dashboard/DeactivateStoreManagerDialog";
import { NavbarAvatar } from "@/components/shared/navbar/NavbarAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStoreManagers, useStores } from "@/hooks/useCatalog";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { activateStoreManager } from "@/services/catalog";
import type { StoreManagerProfile } from "@/types/catalog";

function ManagerRowSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex flex-col gap-4 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 sm:flex-row sm:items-center"
    >
      <div className="flex min-w-0 flex-1 items-center gap-3 px-5 py-4">
        <div className="size-11 shrink-0 animate-pulse rounded-full bg-neutral-200" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-3 w-3/5 animate-pulse rounded-md bg-neutral-200" />
        </div>
      </div>
      <div className="px-5 pb-4 sm:w-40 sm:px-5 sm:pb-0">
        <div className="h-8 animate-pulse rounded-lg bg-neutral-200" />
      </div>
    </Card>
  );
}

export default function AdminStoreManagersPage() {
  const {
    data: managersData,
    isLoading: isManagersLoading,
    error: managersError,
    refetch: refetchManagers,
  } = useStoreManagers();
  const { data: storesData, isLoading: isStoresLoading } = useStores();

  const [selectedManager, setSelectedManager] =
    useState<StoreManagerProfile | null>(null);
  const [deactivateDialogOpen, setDeactivateDialogOpen] = useState(false);
  const [pendingManagerId, setPendingManagerId] = useState<string | null>(
    null
  );

  const managers = useMemo(() => managersData ?? [], [managersData]);
  const stores = useMemo(() => storesData ?? [], [storesData]);

  const assignedStoreNamesByManager = useMemo(() => {
    const namesByManager: Record<string, string[]> = {};

    for (const store of stores) {
      const existing = namesByManager[store.storeManagerId];
      namesByManager[store.storeManagerId] = existing
        ? [...existing, store.storeName]
        : [store.storeName];
    }

    return namesByManager;
  }, [stores]);

  function openDeactivateDialog(manager: StoreManagerProfile) {
    setSelectedManager(manager);
    setDeactivateDialogOpen(true);
  }

  async function handleActivate(manager: StoreManagerProfile) {
    if (pendingManagerId) {
      return;
    }

    setPendingManagerId(manager._id);

    try {
      await activateStoreManager(manager._id);
      toast.success("Store manager account activated successfully.");
      refetchManagers();
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to activate the store manager account. Please try again."
        )
      );
    } finally {
      setPendingManagerId(null);
    }
  }

  const isActionPending = pendingManagerId !== null;

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          Admin
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Manage Store Managers
        </h2>
        <p className="text-sm text-neutral-600">
          View registered Store Manager accounts, their assigned stores, and
          account status.
        </p>
      </div>

      {managersError ? (
        <DashboardApiNotice
          variant="error"
          title="Unable to load store managers"
          message={managersError}
          onRetry={refetchManagers}
        />
      ) : null}

      {isManagersLoading ? (
        <>
          <p role="status" className="sr-only">
            Loading store managers...
          </p>
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <ManagerRowSkeleton key={index} />
            ))}
          </div>
        </>
      ) : managersError ? null : managers.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UserCog className="size-5" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                No store managers yet
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Registered Store Manager accounts will appear here once
                someone signs up with the Store Manager role.
              </p>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {managers.map((manager) => {
            const assignedStores =
              assignedStoreNamesByManager[manager._id] ?? [];
            const isPending = pendingManagerId === manager._id;

            return (
              <Card
                key={manager._id}
                className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md"
              >
                <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <NavbarAvatar
                      name={manager.name}
                      imageUrl={manager.image}
                      className="size-11 text-sm"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-neutral-900">
                          {manager.name}
                        </h3>
                        <Badge
                          variant={
                            manager.isActive ? "secondary" : "outline"
                          }
                          className={cn(
                            "h-5 rounded-full px-2 text-[11px] font-semibold",
                            manager.isActive
                              ? "bg-primary/10 text-primary hover:bg-primary/10"
                              : "text-neutral-500"
                          )}
                        >
                          {manager.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </div>
                      <p className="truncate text-sm text-neutral-600">
                        {manager.email}
                      </p>
                      <p className="flex items-center gap-1.5 text-xs text-neutral-500">
                        <StoreIcon className="size-3.5 shrink-0" />
                        {isStoresLoading
                          ? "Loading assigned store…"
                          : assignedStores.length > 0
                            ? assignedStores.join(", ")
                            : "Not assigned to a store"}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0 sm:w-36">
                    {manager.isActive ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isActionPending}
                        aria-label={`Deactivate ${manager.name}`}
                        onClick={() => openDeactivateDialog(manager)}
                        className="h-9 w-full gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium text-destructive hover:bg-destructive/10 hover:text-destructive sm:w-36"
                      >
                        <Power className="size-3.5" />
                        Deactivate
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isActionPending}
                        aria-busy={isPending}
                        aria-label={`Activate ${manager.name}`}
                        onClick={() => handleActivate(manager)}
                        className="h-9 w-full gap-1.5 rounded-lg text-xs font-semibold shadow-xs sm:w-36"
                      >
                        {isPending ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Power className="size-3.5" />
                        )}
                        {isPending ? "Activating…" : "Activate"}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <DeactivateStoreManagerDialog
        open={deactivateDialogOpen}
        onOpenChange={setDeactivateDialogOpen}
        manager={selectedManager}
        onDeactivated={() => {
          setPendingManagerId(null);
          refetchManagers();
        }}
      />
    </div>
  );
}
