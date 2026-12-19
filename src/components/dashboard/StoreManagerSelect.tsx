"use client";

import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { StoreManagerProfile } from "@/types/catalog";

export interface StoreManagerAssignmentInfo {
  storeId: string;
  storeName: string;
}

export interface StoreManagerSelectProps {
  id: string;
  label: string;
  managers: StoreManagerProfile[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedById?: string;
  assignmentsByManager?: Record<string, StoreManagerAssignmentInfo>;
  currentStoreId?: string | null;
  placeholder: string;
}

export function formatManagerOptionLabel(
  manager: StoreManagerProfile,
  assignmentsByManager: Record<string, StoreManagerAssignmentInfo> | undefined,
  currentStoreId: string | null | undefined
): string {
  const assignment = assignmentsByManager?.[manager._id];
  const assignmentNote =
    assignment && assignment.storeId !== currentStoreId
      ? ` — assigned to ${assignment.storeName}`
      : assignment && currentStoreId
        ? " — current manager"
        : "";
  const inactiveNote = manager.isActive ? "" : " (inactive)";

  return `${manager.name} (${manager.email})${assignmentNote}${inactiveNote}`;
}

export function StoreManagerSelect({
  id,
  label,
  managers,
  value,
  onChange,
  disabled = false,
  invalid = false,
  describedById,
  assignmentsByManager,
  currentStoreId = null,
  placeholder,
}: StoreManagerSelectProps) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-neutral-800">
        {label}
        <span aria-hidden="true" className="text-destructive"> *</span>
      </Label>
      <select
        id={id}
        className={cn(
          "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm shadow-xs transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
        )}
        value={value}
        disabled={disabled}
        aria-invalid={invalid}
        aria-describedby={describedById}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {managers.map((manager) => (
          <option
            key={manager._id}
            value={manager._id}
            disabled={!manager.isActive && manager._id !== value}
          >
            {formatManagerOptionLabel(
              manager,
              assignmentsByManager,
              currentStoreId
            )}
          </option>
        ))}
      </select>
    </div>
  );
}

export function ManagersLoadingRetry({
  isLoading,
  error,
  onRetry,
}: {
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (isLoading) {
    return (
      <p role="status" className="text-xs text-neutral-500">
        Loading store managers…
      </p>
    );
  }

  if (error) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p role="alert" className="text-xs font-medium text-destructive">
          {error}
        </p>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={onRetry}
          className="h-6 rounded-md border-neutral-200 bg-white px-2 text-[11px]"
        >
          Retry
        </Button>
      </div>
    );
  }

  return null;
}
