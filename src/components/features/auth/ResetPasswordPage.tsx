"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CircleAlert,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  ShoppingBasket,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Toaster } from "@/components/ui/sonner";
import { resetPassword } from "@/lib/auth-client";
import {
  getAuthErrorMessage,
  validateResetPasswordForm,
  type FieldErrors,
  type ResetPasswordField,
} from "@/lib/auth-utils";

function isInvalidTokenError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const record = error as {
    code?: unknown;
    message?: unknown;
    statusText?: unknown;
  };
  const code =
    typeof record.code === "string" ? record.code.toUpperCase() : "";
  const message =
    typeof record.message === "string"
      ? record.message.toLowerCase()
      : typeof record.statusText === "string"
        ? record.statusText.toLowerCase()
        : "";

  return (
    code === "INVALID_TOKEN" ||
    message.includes("invalid token") ||
    message.includes("token is invalid") ||
    message.includes("expired")
  );
}

function ResetPasswordCard({ children }: { children: ReactNode }) {
  return (
    <section className="relative flex flex-1 items-center justify-center overflow-hidden bg-neutral-50/70 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-primary/6 to-transparent"
      />

      <div className="relative w-full max-w-md animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
        <Card className="border-0 bg-white py-6 shadow-sm ring-1 ring-neutral-200/80 sm:py-7">
          <CardHeader className="space-y-3 px-6 text-center sm:px-8">
            <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <ShoppingBasket className="size-5" />
            </div>

            <span className="mx-auto inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              Account recovery
            </span>

            <div className="space-y-1">
              <CardTitle className="text-2xl font-bold tracking-tight text-neutral-900">
                Reset your password
              </CardTitle>
              <CardDescription className="text-sm text-neutral-600">
                Choose a new password for your GreenBasket account.
              </CardDescription>
            </div>
          </CardHeader>

          {children}

          <CardFooter className="mt-2 justify-center border-neutral-100 bg-neutral-50/60 px-6 py-4 text-sm text-neutral-600 sm:px-8">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 font-semibold text-primary underline-offset-4 transition-colors duration-200 hover:underline"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to Login
            </Link>
          </CardFooter>
        </Card>
      </div>
    </section>
  );
}

export function ResetPasswordPageSkeleton() {
  return (
    <ResetPasswordCard>
      <CardContent className="space-y-5 px-6 pt-2 sm:px-8">
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center gap-3 py-4 text-center"
        >
          <Loader2
            className="size-6 animate-spin text-primary"
            aria-hidden="true"
          />
          <p className="text-sm text-neutral-600">
            Checking your reset link...
          </p>
        </div>
      </CardContent>
    </ResetPasswordCard>
  );
}

export function ResetPasswordPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() ?? "";
  const callbackError = searchParams.get("error");
  const [tokenInvalidated, setTokenInvalidated] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<ResetPasswordField>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isComplete, setIsComplete] = useState(false);

  const hasValidToken =
    Boolean(token) && !callbackError && !tokenInvalidated;

  useEffect(() => {
    if (!isComplete) {
      return;
    }

    const timer = window.setTimeout(() => {
      router.replace("/login");
      router.refresh();
    }, 1200);

    return () => window.clearTimeout(timer);
  }, [isComplete, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hasValidToken || isSubmitting || isComplete) {
      return;
    }

    const validationErrors = validateResetPasswordForm({
      password,
      confirmPassword,
    });
    setErrors(validationErrors);
    setSubmitError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await resetPassword({
        newPassword: password,
        token,
      });

      if (error) {
        if (isInvalidTokenError(error)) {
          setTokenInvalidated(true);
          setSubmitError(null);
          toast.error("This password reset link is invalid or has expired.");
          return;
        }

        const message = getAuthErrorMessage(
          error,
          "Unable to reset your password. Please try again.",
        );
        setSubmitError(message);
        toast.error(message);
        return;
      }

      toast.success(
        "Password reset successfully. Please log in with your new password.",
      );
      setIsComplete(true);
    } catch (error) {
      const message = getAuthErrorMessage(
        error,
        "Unable to reach the authentication server. Please try again.",
      );
      setSubmitError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isComplete) {
    return (
      <>
        <ResetPasswordCard>
          <CardContent className="space-y-5 px-6 pt-2 sm:px-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CheckCircle2 className="size-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-neutral-900">
                  Password reset successfully
                </h2>
                <p role="status" className="text-sm text-neutral-600">
                  Your password has been updated. Redirecting you to login...
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => {
                router.replace("/login");
                router.refresh();
              }}
              className="h-10 w-full rounded-lg text-sm font-semibold shadow-xs transition-all duration-200"
            >
              Go to Login
            </Button>
          </CardContent>
        </ResetPasswordCard>
        <Toaster position="top-right" />
      </>
    );
  }

  if (!hasValidToken) {
    return (
      <>
        <ResetPasswordCard>
          <CardContent className="space-y-5 px-6 pt-2 sm:px-8">
            <div className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                <CircleAlert className="size-6" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-base font-semibold text-neutral-900">
                  This reset link is invalid or expired
                </h2>
                <p role="alert" className="text-sm text-neutral-600">
                  Password reset links can only be used once and expire after 1
                  hour. Request a new link to continue.
                </p>
              </div>
            </div>

            <Button
              type="button"
              onClick={() => router.push("/forgot-password")}
              className="h-10 w-full rounded-lg text-sm font-semibold shadow-xs transition-all duration-200"
            >
              Request a New Reset Link
            </Button>
          </CardContent>
        </ResetPasswordCard>
        <Toaster position="top-right" />
      </>
    );
  }

  return (
    <>
      <ResetPasswordCard>
        <CardContent className="space-y-5 px-6 pt-2 sm:px-8">
          {submitError ? (
            <p
              role="alert"
              className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {submitError}
            </p>
          ) : null}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="reset-password" className="text-neutral-800">
                New Password
              </Label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                />
                <Input
                  id="reset-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Create a strong password"
                  className="h-10 pr-10 pl-9"
                  value={password}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={
                    errors.password
                      ? "reset-password-error"
                      : "reset-password-hint"
                  }
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({
                        ...prev,
                        password: undefined,
                      }));
                    }
                    if (submitError) {
                      setSubmitError(null);
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
                  aria-pressed={showPassword}
                  disabled={isSubmitting}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-1.5 -translate-y-1/2 text-neutral-500 transition-colors duration-200 hover:bg-neutral-100 hover:text-neutral-900"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
              {errors.password ? (
                <p
                  id="reset-password-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.password}
                </p>
              ) : (
                <p
                  id="reset-password-hint"
                  className="text-xs text-neutral-500"
                >
                  At least 6 characters, including uppercase and lowercase
                  letters.
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reset-confirm-password" className="text-neutral-800">
                Confirm Password
              </Label>
              <div className="relative">
                <Lock
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                />
                <Input
                  id="reset-confirm-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  className="h-10 pl-9"
                  value={confirmPassword}
                  disabled={isSubmitting}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword
                      ? "reset-confirm-password-error"
                      : undefined
                  }
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    if (errors.confirmPassword) {
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: undefined,
                      }));
                    }
                    if (submitError) {
                      setSubmitError(null);
                    }
                  }}
                />
              </div>
              {errors.confirmPassword ? (
                <p
                  id="reset-confirm-password-error"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.confirmPassword}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
              className="h-10 w-full gap-2 rounded-lg text-sm font-semibold shadow-xs transition-all duration-200"
            >
              {isSubmitting ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : null}
              {isSubmitting ? "Updating Password..." : "Reset Password"}
            </Button>
          </form>
        </CardContent>
      </ResetPasswordCard>
      <Toaster position="top-right" />
    </>
  );
}
