"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { DashboardApiNotice } from "@/components/dashboard/DashboardStates";
import { NavbarAvatar } from "@/components/shared/navbar/NavbarAvatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateUser, useSession } from "@/lib/auth-client";
import { getAuthErrorMessage } from "@/lib/auth-utils";
import { cn } from "cn";

type ProfileField = "name" | "imageUrl";
type ProfileFieldErrors = Partial<Record<ProfileField, string>>;

export interface DashboardProfileSettingsProps {
  eyebrow: string;
  heading: string;
  roleLabel: string;
}

function validateProfileForm(
  name: string,
  imageUrl: string
): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};

  const trimmedName = name.trim();
  if (!trimmedName) {
    errors.name = "Full name is required.";
  } else if (trimmedName.length > 100) {
    errors.name = "Full name must be at most 100 characters.";
  }

  const trimmedImageUrl = imageUrl.trim();
  if (trimmedImageUrl) {
    if (trimmedImageUrl.length > 2048) {
      errors.imageUrl = "Profile photo URL must be at most 2048 characters.";
    } else {
      try {
        const parsedUrl = new URL(trimmedImageUrl);
        if (
          parsedUrl.protocol !== "http:" &&
          parsedUrl.protocol !== "https:"
        ) {
          errors.imageUrl = "Enter a valid http(s) profile photo URL.";
        }
      } catch {
        errors.imageUrl = "Enter a valid http(s) profile photo URL.";
      }
    }
  }

  return errors;
}

function ProfileSkeleton() {
  return (
    <div aria-hidden="true" className="space-y-6">
      <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
        <CardContent className="flex items-center gap-4 p-5 sm:p-6">
          <div className="size-20 shrink-0 animate-pulse rounded-full bg-neutral-200" />
          <div className="flex-1 space-y-2">
            <div className="h-5 w-1/3 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-4 w-1/2 animate-pulse rounded-md bg-neutral-200" />
            <div className="h-5 w-24 animate-pulse rounded-full bg-neutral-200" />
          </div>
        </CardContent>
      </Card>
      <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="h-4 w-1/4 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-10 animate-pulse rounded-lg bg-neutral-200" />
          <div className="h-4 w-1/4 animate-pulse rounded-md bg-neutral-200" />
          <div className="h-10 animate-pulse rounded-lg bg-neutral-200" />
        </CardContent>
      </Card>
    </div>
  );
}

export function DashboardProfileSettings({
  eyebrow,
  heading,
  roleLabel,
}: DashboardProfileSettingsProps) {
  const {
    data: session,
    isPending,
    error: sessionError,
    refetch: refetchSession,
  } = useSession();
  const [name, setName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [errors, setErrors] = useState<ProfileFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [formUserId, setFormUserId] = useState<string | null>(null);

  const user = session?.user;

  // Prefill the form from the authenticated session once it resolves
  // (and whenever a different account becomes active).
  if (user && user.id !== formUserId) {
    setFormUserId(user.id);
    setName(user.name ?? "");
    setImageUrl(user.image ?? "");
    setErrors({});
  }

  const isActive =
    (user as { isActive?: unknown } | undefined)?.isActive !== false;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    const validationErrors = validateProfileForm(name, imageUrl);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    const trimmedImageUrl = imageUrl.trim();

    setIsSaving(true);

    try {
      const { error } = await updateUser({
        name: name.trim(),
        image: trimmedImageUrl ? trimmedImageUrl : null,
      });

      if (error) {
        toast.error(
          getAuthErrorMessage(
            error,
            "Failed to update your profile. Please try again."
          )
        );
        return;
      }

      await refetchSession();
      toast.success("Profile updated successfully.");
    } catch (caughtError) {
      toast.error(
        getAuthErrorMessage(
          caughtError,
          "Unable to reach the authentication server. Please try again."
        )
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isPending || (!user && !sessionError)) {
    return (
      <div className="w-full space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            {eyebrow}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            {heading}
          </h2>
        </div>
        <p role="status" className="sr-only">
          Loading profile...
        </p>
        <ProfileSkeleton />
      </div>
    );
  }

  if (sessionError || !user) {
    return (
      <div className="w-full space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            {eyebrow}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
            {heading}
          </h2>
        </div>
        <DashboardApiNotice
          variant="error"
          title="Unable to load your profile"
          message={
            sessionError instanceof Error
              ? sessionError.message
              : "Your profile could not be loaded. Please retry."
          }
          onRetry={() => void refetchSession()}
        />
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          {eyebrow}
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          {heading}
        </h2>
        <p className="text-sm text-neutral-600">
          View and update your personal information.
        </p>
      </div>

      <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
        <CardContent className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
          <NavbarAvatar
            name={user.name}
            imageUrl={user.image ?? null}
            className="size-20 text-lg"
          />
          <div className="min-w-0 space-y-1">
            <h3 className="truncate text-lg font-bold text-neutral-900">
              {user.name}
            </h3>
            <p className="truncate text-sm text-neutral-600">{user.email}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <Badge
                variant="secondary"
                className="h-6 rounded-full bg-primary/10 px-2.5 text-[11px] font-semibold text-primary hover:bg-primary/10"
              >
                {roleLabel}
              </Badge>
              <Badge
                variant={isActive ? "secondary" : "outline"}
                className={cn(
                  "h-6 rounded-full px-2.5 text-[11px] font-semibold",
                  isActive
                    ? "bg-primary/10 text-primary hover:bg-primary/10"
                    : "text-neutral-500"
                )}
              >
                {isActive ? "Active" : "Inactive"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="border-0 bg-white py-0 shadow-sm ring-1 ring-neutral-200/80">
        <CardContent className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="profile-name" className="text-neutral-800">
                Full Name
                <span aria-hidden="true" className="text-destructive"> *</span>
              </Label>
              <Input
                id="profile-name"
                type="text"
                autoComplete="name"
                maxLength={100}
                placeholder="Your full name"
                className="h-10 max-w-xl"
                value={name}
                disabled={isSaving}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "profile-name-error" : undefined}
                onChange={(event) => {
                  setName(event.target.value);
                  if (errors.name) {
                    setErrors((previous) => ({ ...previous, name: undefined }));
                  }
                }}
              />
              {errors.name ? (
                <p
                  id="profile-name-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.name}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-image" className="text-neutral-800">
                Profile Photo URL
              </Label>
              <Input
                id="profile-image"
                type="url"
                inputMode="url"
                maxLength={2048}
                placeholder="https://example.com/your-photo.jpg"
                className="h-10 max-w-xl"
                value={imageUrl}
                disabled={isSaving}
                aria-invalid={Boolean(errors.imageUrl)}
                aria-describedby={
                  errors.imageUrl
                    ? "profile-image-error"
                    : "profile-image-hint"
                }
                onChange={(event) => {
                  setImageUrl(event.target.value);
                  if (errors.imageUrl) {
                    setErrors((previous) => ({
                      ...previous,
                      imageUrl: undefined,
                    }));
                  }
                }}
              />
              {errors.imageUrl ? (
                <p
                  id="profile-image-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.imageUrl}
                </p>
              ) : (
                <p id="profile-image-hint" className="text-xs text-neutral-500">
                  Paste a direct http(s) image URL. Leave empty to remove the
                  photo.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-email" className="text-neutral-800">
                Email Address
              </Label>
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                disabled
                readOnly
                aria-describedby="profile-email-hint"
                className="h-10 max-w-xl bg-neutral-50"
              />
              <p id="profile-email-hint" className="text-xs text-neutral-500">
                Your email, role, and account status cannot be changed here.
              </p>
            </div>

            <div className="flex justify-end border-t border-neutral-100 pt-5">
              <Button
                type="submit"
                disabled={isSaving}
                aria-busy={isSaving}
                className="h-10 gap-2 rounded-lg px-4 text-sm font-semibold shadow-xs"
              >
                {isSaving ? <Loader2 className="size-4 animate-spin" /> : null}
                {isSaving ? "Saving Changes…" : "Save Changes"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
