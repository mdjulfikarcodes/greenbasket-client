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
import {
  ManagersLoadingRetry,
  StoreManagerSelect,
  type StoreManagerAssignmentInfo,
} from "@/components/dashboard/StoreManagerSelect";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { createStore } from "@/services/catalog";
import type { StoreManagerProfile } from "@/types/catalog";

export interface StoreFormValues {
  storeName: string;
  description: string;
  address: string;
  contactNumber: string;
  email: string;
  storeManagerId: string;
}

export type StoreFormField = keyof StoreFormValues;
export type StoreFormErrors = Partial<Record<StoreFormField, string>>;

const EMPTY_VALUES: StoreFormValues = {
  storeName: "",
  description: "",
  address: "",
  contactNumber: "",
  email: "",
  storeManagerId: "",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTACT_NUMBER_PATTERN = /^[+0-9][0-9+\-().\s]{4,29}$/;

export function validateStoreForm(
  values: StoreFormValues,
  managers: StoreManagerProfile[] | null
): StoreFormErrors {
  const errors: StoreFormErrors = {};

  const storeName = values.storeName.trim();
  if (!storeName) {
    errors.storeName = "Store name is required.";
  } else if (storeName.length > 150) {
    errors.storeName = "Store name must be at most 150 characters.";
  }

  const description = values.description.trim();
  if (!description) {
    errors.description = "Description is required.";
  } else if (description.length > 2000) {
    errors.description = "Description must be at most 2000 characters.";
  }

  const address = values.address.trim();
  if (!address) {
    errors.address = "Address is required.";
  } else if (address.length > 500) {
    errors.address = "Address must be at most 500 characters.";
  }

  const contactNumber = values.contactNumber.trim();
  if (!contactNumber) {
    errors.contactNumber = "Contact number is required.";
  } else if (contactNumber.length > 30) {
    errors.contactNumber = "Contact number must be at most 30 characters.";
  } else if (!CONTACT_NUMBER_PATTERN.test(contactNumber)) {
    errors.contactNumber =
      "Enter a valid phone number (5-30 characters: digits, spaces, +, -, parentheses, or dots).";
  }

  const email = values.email.trim();
  if (email) {
    if (email.length > 254) {
      errors.email = "Email must be at most 254 characters.";
    } else if (!EMAIL_PATTERN.test(email)) {
      errors.email = "Enter a valid email address.";
    }
  }

  const storeManagerId = values.storeManagerId.trim();
  if (!storeManagerId) {
    errors.storeManagerId = "Select a store manager.";
  } else if (managers !== null) {
    const manager = managers.find((item) => item._id === storeManagerId);
    if (!manager) {
      errors.storeManagerId = "Select a valid store manager.";
    } else if (!manager.isActive) {
      errors.storeManagerId = "Select an active store manager account.";
    }
  }

  return errors;
}

export interface StoreFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  managers: StoreManagerProfile[];
  managersLoading: boolean;
  managersError: string | null;
  onRetryManagers: () => void;
  assignmentsByManager?: Record<string, StoreManagerAssignmentInfo>;
  onCreated: () => void;
}

export function StoreFormDialog({
  open,
  onOpenChange,
  managers,
  managersLoading,
  managersError,
  onRetryManagers,
  assignmentsByManager,
  onCreated,
}: StoreFormDialogProps) {
  const [values, setValues] = useState<StoreFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<StoreFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);

  if (open && !wasOpen) {
    setWasOpen(true);
    setValues(EMPTY_VALUES);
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

  function updateField(field: StoreFormField, value: string) {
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

    const validationErrors = validateStoreForm(values, managers);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const email = values.email.trim();

    setIsSaving(true);

    try {
      await createStore({
        storeName: values.storeName.trim(),
        description: values.description.trim(),
        address: values.address.trim(),
        contactNumber: values.contactNumber.trim(),
        ...(email ? { email } : {}),
        storeManagerId: values.storeManagerId.trim(),
      });

      toast.success("Store created successfully.");
      onCreated();
      onOpenChange(false);
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Failed to create the store. Please check your details and try again."
        )
      );
    } finally {
      setIsSaving(false);
    }
  }

  const managersUnavailable = managersLoading || Boolean(managersError);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>Add Store</DialogTitle>
            <DialogDescription>
              Create a new store and assign its Store Manager.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 px-6 pt-4">
            <div className="space-y-1.5">
              <Label htmlFor="store-form-name" className="text-neutral-800">
                Store Name
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <Input
                id="store-form-name"
                type="text"
                autoComplete="off"
                maxLength={150}
                placeholder="e.g. GreenBasket Dhaka"
                className="h-10"
                value={values.storeName}
                disabled={isSaving}
                aria-invalid={Boolean(errors.storeName)}
                aria-describedby={
                  errors.storeName ? "store-form-name-error" : undefined
                }
                onChange={(event) =>
                  updateField("storeName", event.target.value)
                }
              />
              {errors.storeName ? (
                <p
                  id="store-form-name-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.storeName}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="store-form-description"
                className="text-neutral-800"
              >
                Description
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <textarea
                id="store-form-description"
                rows={3}
                maxLength={2000}
                placeholder="Describe the store."
                className="min-h-20 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
                value={values.description}
                disabled={isSaving}
                aria-invalid={Boolean(errors.description)}
                aria-describedby={
                  errors.description
                    ? "store-form-description-error"
                    : undefined
                }
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
              />
              {errors.description ? (
                <p
                  id="store-form-description-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.description}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="store-form-address" className="text-neutral-800">
                Address
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <Input
                id="store-form-address"
                type="text"
                autoComplete="off"
                maxLength={500}
                placeholder="Street address, city"
                className="h-10"
                value={values.address}
                disabled={isSaving}
                aria-invalid={Boolean(errors.address)}
                aria-describedby={
                  errors.address ? "store-form-address-error" : undefined
                }
                onChange={(event) =>
                  updateField("address", event.target.value)
                }
              />
              {errors.address ? (
                <p
                  id="store-form-address-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.address}
                </p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label
                  htmlFor="store-form-contact"
                  className="text-neutral-800"
                >
                  Contact Number
                  <span aria-hidden="true" className="text-destructive"> *</span>
                </Label>
                <Input
                  id="store-form-contact"
                  type="tel"
                  autoComplete="tel"
                  maxLength={30}
                  placeholder="+880 1XXX-XXXXXX"
                  className="h-10"
                  value={values.contactNumber}
                  disabled={isSaving}
                  aria-invalid={Boolean(errors.contactNumber)}
                  aria-describedby={
                    errors.contactNumber
                      ? "store-form-contact-error"
                      : undefined
                  }
                  onChange={(event) =>
                    updateField("contactNumber", event.target.value)
                  }
                />
                {errors.contactNumber ? (
                  <p
                    id="store-form-contact-error"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.contactNumber}
                  </p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="store-form-email" className="text-neutral-800">
                  Email
                </Label>
                <Input
                  id="store-form-email"
                  type="email"
                  autoComplete="email"
                  maxLength={254}
                  placeholder="store@example.com"
                  className="h-10"
                  value={values.email}
                  disabled={isSaving}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "store-form-email-error" : "store-form-email-hint"
                  }
                  onChange={(event) =>
                    updateField("email", event.target.value)
                  }
                />
                {errors.email ? (
                  <p
                    id="store-form-email-error"
                    className="text-xs font-medium text-destructive"
                  >
                    {errors.email}
                  </p>
                ) : (
                  <p id="store-form-email-hint" className="text-xs text-neutral-500">
                    Optional.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <StoreManagerSelect
                id="store-form-manager"
                label="Store Manager"
                managers={managers}
                value={values.storeManagerId}
                onChange={(value) => updateField("storeManagerId", value)}
                disabled={isSaving || managersUnavailable}
                invalid={Boolean(errors.storeManagerId)}
                describedById={
                  errors.storeManagerId
                    ? "store-form-manager-error"
                    : undefined
                }
                assignmentsByManager={assignmentsByManager}
                placeholder={
                  managersLoading
                    ? "Loading store managers…"
                    : managersError
                      ? "Store managers unavailable"
                      : "Select a store manager"
                }
              />
              {errors.storeManagerId ? (
                <p
                  id="store-form-manager-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.storeManagerId}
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
              disabled={isSaving || managersUnavailable}
              aria-busy={isSaving}
              className="h-10 gap-2 rounded-lg px-4 font-semibold shadow-xs"
            >
              {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
              {isSaving ? "Creating Store…" : "Create Store"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
