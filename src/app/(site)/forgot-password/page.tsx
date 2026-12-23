"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Mail,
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
import {
  validateForgotPasswordForm,
  type FieldErrors,
  type ForgotPasswordField,
} from "@/lib/auth-utils";
import { requestPasswordReset } from "@/lib/auth-client";

const REQUEST_ERROR_MESSAGE =
  "We couldn't process your password reset request right now. Please try again later.";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState<FieldErrors<ForgotPasswordField>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateForgotPasswordForm({ email });
    setErrors(validationErrors);
    setRequestError(null);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      const { error } = await requestPasswordReset({
        email: email.trim(),
        redirectTo: "/reset-password",
      });

      if (error) {
        setRequestError(REQUEST_ERROR_MESSAGE);
        toast.error(REQUEST_ERROR_MESSAGE);
        return;
      }

      setIsSubmitted(true);
      toast.success(
        "If an account exists for that email, a password reset link has been sent.",
      );
    } catch {
      setRequestError(REQUEST_ERROR_MESSAGE);
      toast.error(REQUEST_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleUseDifferentEmail() {
    setIsSubmitted(false);
    setEmail("");
    setErrors({});
    setRequestError(null);
  }

  return (
    <>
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
                  Forgot your password?
                </CardTitle>
                <CardDescription className="text-sm text-neutral-600">
                  Enter your account email and we&apos;ll send you a link to
                  reset your password.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-5 px-6 pt-2 sm:px-8">
              {isSubmitted ? (
                <div className="space-y-5">
                  <div className="flex flex-col items-center gap-3 text-center">
                    <div className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <CheckCircle2 className="size-6" aria-hidden="true" />
                    </div>
                    <div className="space-y-1.5">
                      <h2 className="text-base font-semibold text-neutral-900">
                        Check your email
                      </h2>
                      <p role="status" className="text-sm text-neutral-600">
                        If an account exists with that email, we&apos;ve sent a
                        password reset link. Please check your inbox and spam
                        folder.
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleUseDifferentEmail}
                    className="h-10 w-full rounded-lg text-sm font-medium"
                  >
                    Use a Different Email
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {requestError ? (
                    <p
                      role="alert"
                      className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                    >
                      {requestError}
                    </p>
                  ) : null}

                  <div className="space-y-1.5">
                    <Label htmlFor="forgot-email" className="text-neutral-800">
                      Email Address
                    </Label>
                    <div className="relative">
                      <Mail
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                      />
                      <Input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        className="h-10 pl-9"
                        value={email}
                        disabled={isSubmitting}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={
                          errors.email ? "forgot-email-error" : undefined
                        }
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (errors.email) {
                            setErrors((prev) => ({
                              ...prev,
                              email: undefined,
                            }));
                          }
                          if (requestError) {
                            setRequestError(null);
                          }
                        }}
                      />
                    </div>
                    {errors.email ? (
                      <p
                        id="forgot-email-error"
                        className="text-xs font-medium text-destructive"
                      >
                        {errors.email}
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
                    {isSubmitting ? "Sending Reset Link..." : "Send Reset Link"}
                  </Button>
                </form>
              )}
            </CardContent>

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
      <Toaster position="top-right" />
    </>
  );
}
