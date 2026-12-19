"use client";

import { useMemo, useState } from "react";
import {
  Mail,
  MapPin,
  Phone,
  Plus,
  Store as StoreIcon,
  UserCog,
} from "lucide-react";

import { AssignStoreManagerDialog } from "@/components/dashboard/AssignStoreManagerDialog";
import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { StoreFormDialog } from "@/components/dashboard/StoreFormDialog";
import type { StoreManagerAssignmentInfo } from "@/components/dashboard/StoreManagerSelect";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useStoreManagers, useStores } from "@/hooks/useCatalog";
import { cn } from "cn";
import type { Store } from "@/types/catalog";

function StoreRowSkeleton() {
  return (
    <Card
      aria-hidden="true"
      className="flex flex-col gap-4 border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 sm:flex-row sm:items-center"
    >
      <div className="min-w-0 flex-1 space-y-2 px-5 py-4">
        <div className="h-4 w-2/5 animate-pulse rounded-md bg-neutral-200" />
        <div className="h-3 w-3/4 animate-pulse rounded-md bg-neutral-200" />
        <div className="h-3 w-1/2 animate-pulse rounded-md bg-neutral-200" />
      </div>
      <div className="px-5 pb-4 sm:w-52 sm:px-5 sm:pb-0">
        <div className="h-8 animate-pulse rounded-lg bg-neutral-200" />
      </div>
    </Card>
  );
}

export default function AdminStoresPage() {
  const {
    data: storesData,
    isLoading: isStoresLoading,
    error: storesError,
    refetch: refetchStores,
  } = useStores();
  const {
    data: managersData,
    isLoading: isManagersLoading,
    error: managersError,
    refetch: refetchManagers,
  } = useStoreManagers();

  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedStore, setSelectedStore] = useState<Store | null>(null);

  const stores = useMemo(() => storesData ?? [], [storesData]);
  const managers = useMemo(() => managersData ?? [], [managersData]);

  const assignmentsByManager = useMemo(() => {
    const assignments: Record<string, StoreManagerAssignmentInfo> = {};

    for (const store of stores) {
      if (!(store.storeManagerId in assignments)) {
        assignments[store.storeManagerId] = {
          storeId: store._id,
          storeName: store.storeName,
        };
      }
    }

    return assignments;
  }, [stores]);

  function openAssignDialog(store: Store) {
    setSelectedStore(store);
    setAssignDialogOpen(true);
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Admin
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            Store Management
          </h2>
          <p className="text-sm text-neutral-600">
            Create stores and assign registered Store Managers so they can
            manage their assigned store and products.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setCreateDialogOpen(true)}
          className="h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
        >
          <Plus className="size-4" />
          Add Store
        </Button>
      </div>

      {storesError ? (
        <DashboardApiNotice
          variant="error"
          title="Unable to load stores"
          message={storesError}
          onRetry={refetchStores}
        />
      ) : null}

      {isStoresLoading ? (
        <>
          <p role="status" className="sr-only">
            Loading stores...
          </p>
          <div aria-hidden="true" className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <StoreRowSkeleton key={index} />
            ))}
          </div>
        </>
      ) : storesError ? null : stores.length === 0 ? (
        <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <StoreIcon className="size-5" />
            </span>
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-neutral-900">
                No stores yet
              </h3>
              <p className="mx-auto max-w-md text-sm text-neutral-600">
                Stores will appear here once they are created. Add your first
                store and assign a Store Manager to get started.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setCreateDialogOpen(true)}
              className="mt-1 h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
            >
              <Plus className="size-4" />
              Add Store
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {stores.map((store) => {
            const manager = store.storeManager;

            return (
              <Card
                key={store._id}
                className="border-0 py-0 shadow-sm ring-1 ring-neutral-200/80 transition-shadow duration-200 hover:shadow-md"
              >
                <div className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-neutral-900">
                        {store.storeName}
                      </h3>
                      <Badge
                        variant={store.isActive ? "secondary" : "outline"}
                        className={cn(
                          "h-5 rounded-full px-2 text-[11px] font-semibold",
                          store.isActive
                            ? "bg-primary/10 text-primary hover:bg-primary/10"
                            : "text-neutral-500"
                        )}
                      >
                        {store.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>

                    {store.address ? (
                      <p className="flex items-start gap-1.5 text-sm text-neutral-600">
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-neutral-400" />
                        <span className="line-clamp-2">{store.address}</span>
                      </p>
                    ) : null}

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-neutral-500">
                      {store.contactNumber ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Phone className="size-3.5" />
                          {store.contactNumber}
                        </span>
                      ) : null}
                      {store.email ? (
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="size-3.5" />
                          {store.email}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="min-w-0 space-y-1 lg:w-64 lg:shrink-0">
                    <p className="text-xs font-medium text-neutral-500">
                      Assigned Store Manager
                    </p>
                    {manager ? (
                      <p className="truncate text-sm font-medium text-neutral-900">
                        {manager.name}
                        <span className="ml-2 font-normal text-neutral-500">
                          {manager.email}
                        </span>
                        {!manager.isActive ? (
                          <span className="ml-2 text-xs font-medium text-destructive">
                            Inactive
                          </span>
                        ) : null}
                      </p>
                    ) : (
                      <p className="text-sm font-medium text-destructive">
                        Unassigned
                      </p>
                    )}
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openAssignDialog(store)}
                    aria-label={`${manager ? "Reassign" : "Assign"} manager for ${store.storeName}`}
                    className="h-9 shrink-0 gap-1.5 rounded-lg border-neutral-200 bg-white text-xs font-medium lg:w-44"
                  >
                    <UserCog className="size-3.5" />
                    {manager ? "Reassign Manager" : "Assign Manager"}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <StoreFormDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        managers={managers}
        managersLoading={isManagersLoading}
        managersError={managersError}
        onRetryManagers={refetchManagers}
        assignmentsByManager={assignmentsByManager}
        onCreated={refetchStores}
      />

      <AssignStoreManagerDialog
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
        store={selectedStore}
        managers={managers}
        managersLoading={isManagersLoading}
        managersError={managersError}
        onRetryManagers={refetchManagers}
        assignmentsByManager={assignmentsByManager}
        onAssigned={refetchStores}
      />
    </div>
  );
}
