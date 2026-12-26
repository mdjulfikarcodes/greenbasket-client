"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cn } from "cn";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  ImageIcon,
  Loader2,
  Lock,
  Mail,
  ShoppingBag,
  ShoppingBasket,
  Store,
  User,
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
import { Separator } from "@/components/ui/separator";
import { Toaster } from "@/components/ui/sonner";
import { signUp, signIn } from "@/lib/auth-client";
import {
  getAuthErrorMessage,
  validateRegisterForm,
  type FieldErrors,
  type RegisterField,
  type UserRole,
} from "@/lib/auth-utils";

type RoleChoice = UserRole;
type PendingAction = "credentials" | "google" | null;

interface RegisterPageProps {
  googleAuthEnabled: boolean;
}

const ROLE_OPTIONS: {
  value: RoleChoice;
  label: string;
  description: string;
  icon: typeof Store;
}[] = [
  {
    value: "NORMAL_USER",
    label: "Normal User",
    description: "Browse fresh groceries, manage cart, and track your orders.",
    icon: ShoppingBag,
  },
  {
    value: "STORE_MANAGER",
    label: "Store Manager",
    description: "Manage inventory, store listings, and customer order fulfillment.",
    icon: Store,
  },
];

export default function RegisterPage({ googleAuthEnabled }: RegisterPageProps) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RoleChoice>("NORMAL_USER");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [photoUrl, setPhotoUrl] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors<RegisterField>>({});
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const isSubmitting = pendingAction !== null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    const validationErrors = validateRegisterForm({
      fullName,
      email,
      photoUrl,
      password,
      role: selectedRole,
    });
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setPendingAction("credentials");

    try {
      const { error } = await signUp.email({
        name: fullName.trim(),
        email: email.trim(),
        password,
        image: photoUrl.trim(),
        role: selectedRole,
      });

      if (error) {
        toast.error(
          getAuthErrorMessage(
            error,
            "Registration failed. Please check your details and try again."
          )
        );
        return;
      }

      toast.success("Account created successfully. Please log in.");
      router.push("/login");
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Unable to reach the authentication server. Please try again."
        )
      );
    } finally {
      setPendingAction(null);
    }
  }

  async function handleGoogleSignIn() {
    if (isSubmitting || !googleAuthEnabled) {
      return;
    }

    setPendingAction("google");

    try {
      const { error } = await signIn.social({
        provider: "google",
        callbackURL: "/login?oauth=1",
        newUserCallbackURL: "/login?oauth=1&registered=1",
        errorCallbackURL: "/login?oauth=error",
        additionalData: { role: selectedRole },
      });

      if (error) {
        toast.error(
          getAuthErrorMessage(error, "Google sign-in failed. Please try again.")
        );
      }
    } catch (error) {
      toast.error(
        getAuthErrorMessage(
          error,
          "Unable to reach the authentication server. Please try again."
        )
      );
    } finally {
      setPendingAction(null);
    }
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
                Get started
              </span>

              <div className="space-y-1">
                <CardTitle className="text-2xl font-bold tracking-tight text-neutral-900">
                  Create your GreenBasket account
                </CardTitle>
                <CardDescription className="text-sm text-neutral-600">
                  Join as a shopper or store manager in just a few steps.
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="space-y-5 px-6 pt-2 sm:px-8">
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="register-full-name" className="text-neutral-800">
                    Full Name
                  </Label>
                  <div className="relative">
                    <User
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                    />
                    <Input
                      id="register-full-name"
                      type="text"
                      autoComplete="name"
                      placeholder="Sarah Rahman"
                      className="h-10 pl-9"
                      value={fullName}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.fullName)}
                      aria-describedby={
                        errors.fullName ? "register-full-name-error" : undefined
                      }
                      onChange={(event) => {
                        setFullName(event.target.value);
                        if (errors.fullName) {
                          setErrors((prev) => ({ ...prev, fullName: undefined }));
                        }
                      }}
                    />
                  </div>
                  {errors.fullName ? (
                    <p
                      id="register-full-name-error"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.fullName}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-email" className="text-neutral-800">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                    />
                    <Input
                      id="register-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="h-10 pl-9"
                      value={email}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.email)}
                      aria-describedby={
                        errors.email ? "register-email-error" : undefined
                      }
                      onChange={(event) => {
                        setEmail(event.target.value);
                        if (errors.email) {
                          setErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                    />
                  </div>
                  {errors.email ? (
                    <p
                      id="register-email-error"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-photo-url" className="text-neutral-800">
                    Photo URL
                  </Label>
                  <div className="relative">
                    <ImageIcon
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                    />
                    <Input
                      id="register-photo-url"
                      type="url"
                      placeholder="https://example.com/avatar.jpg"
                      className="h-10 pl-9"
                      value={photoUrl}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.photoUrl)}
                      aria-describedby={
                        errors.photoUrl ? "register-photo-url-error" : undefined
                      }
                      onChange={(event) => {
                        setPhotoUrl(event.target.value);
                        if (errors.photoUrl) {
                          setErrors((prev) => ({ ...prev, photoUrl: undefined }));
                        }
                      }}
                    />
                  </div>
                  {errors.photoUrl ? (
                    <p
                      id="register-photo-url-error"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.photoUrl}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-password" className="text-neutral-800">
                    Password
                  </Label>
                  <div className="relative">
                    <Lock
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-neutral-400"
                    />
                    <input
                      id="register-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="Create a strong password"
                      className="h-10 w-full rounded-md border border-input bg-transparent px-3 pl-9 pr-10 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                      value={password}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={
                        errors.password ? "register-password-error" : undefined
                      }
                      onChange={(event) => {
                        setPassword(event.target.value);
                        if (errors.password) {
                          setErrors((prev) => ({ ...prev, password: undefined }));
                        }
                      }}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      aria-controls="register-password"
                      disabled={isSubmitting}
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute top-1/2 right-1.5 z-10 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-neutral-500 transition-colors duration-200 hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {showPassword ? (
                        <EyeOff aria-hidden="true" className="size-4" />
                      ) : (
                        <Eye aria-hidden="true" className="size-4" />
                      )}
                    </button>
                  </div>
                  {errors.password ? (
                    <p
                      id="register-password-error"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.password}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label className="text-neutral-800">Account Role</Label>
                  <div
                    role="radiogroup"
                    aria-label="Account Role"
                    className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                  >
                    {ROLE_OPTIONS.map((option) => {
                      const Icon = option.icon;
                      const isSelected = selectedRole === option.value;

                      return (
                        <label
                          key={option.value}
                          className={cn(
                            "relative flex cursor-pointer flex-col gap-1.5 rounded-xl border p-3.5 transition-all duration-200",
                            isSelected
                              ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                              : "border-neutral-200 bg-white hover:border-primary/40 hover:bg-neutral-50/70"
                          )}
                        >
                          <input
                            type="radio"
                            name="role"
                            value={option.value}
                            checked={isSelected}
                            disabled={isSubmitting}
                            onChange={() => {
                              setSelectedRole(option.value);
                              if (errors.role) {
                                setErrors((prev) => ({
                                  ...prev,
                                  role: undefined,
                                }));
                              }
                            }}
                            className="sr-only"
                          />

                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-sm font-semibold text-neutral-900">
                              <Icon
                                className={cn(
                                  "size-4 transition-colors duration-200",
                                  isSelected ? "text-primary" : "text-neutral-500"
                                )}
                              />
                              <span>{option.label}</span>
                            </span>
                            {isSelected ? (
                              <CheckCircle2 className="size-4 shrink-0 text-primary" />
                            ) : null}
                          </div>

                          <p className="text-xs leading-relaxed text-neutral-500">
                            {option.description}
                          </p>
                        </label>
                      );
                    })}
                  </div>
                  {errors.role ? (
                    <p
                      id="register-role-error"
                      className="text-xs font-medium text-destructive"
                    >
                      {errors.role}
                    </p>
                  ) : null}
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  aria-busy={pendingAction === "credentials"}
                  className="h-10 w-full gap-2 rounded-lg text-sm font-semibold shadow-xs transition-all duration-200"
                >
                  {pendingAction === "credentials" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  Register
                </Button>
              </form>

              {googleAuthEnabled ? (
                <>
                  <div className="relative flex items-center py-1">
                    <Separator className="flex-1 bg-neutral-200" />
                    <span className="px-3 text-xs font-medium tracking-wide text-neutral-400 uppercase">
                      or
                    </span>
                    <Separator className="flex-1 bg-neutral-200" />
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting}
                    aria-busy={pendingAction === "google"}
                    onClick={handleGoogleSignIn}
                    className="h-10 w-full gap-2.5 rounded-lg border-neutral-200 bg-white font-medium text-neutral-700 shadow-2xs transition-all duration-200 hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900"
                  >
                    {pendingAction === "google" ? (
                      <Loader2 className="size-4 shrink-0 animate-spin" />
                    ) : (
                      <svg
                        viewBox="0 0 24 24"
                        className="size-4 shrink-0"
                        aria-hidden="true"
                      >
                        <path
                          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                          fill="#4285F4"
                        />
                        <path
                          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                          fill="#34A853"
                        />
                        <path
                          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                          fill="#FBBC05"
                        />
                        <path
                          d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                          fill="#EA4335"
                        />
                      </svg>
                    )}
                    <span>Register with Google</span>
                  </Button>
                </>
              ) : (
                <p className="rounded-lg border border-dashed border-neutral-200 bg-neutral-50 px-3 py-2.5 text-center text-xs font-medium text-neutral-500">
                  Google registration is currently unavailable.
                </p>
              )}
            </CardContent>

            <CardFooter className="mt-2 justify-center border-neutral-100 bg-neutral-50/60 px-6 py-4 text-sm text-neutral-600 sm:px-8">
              <span>
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-semibold text-primary underline-offset-4 transition-colors duration-200 hover:underline"
                >
                  Login
                </Link>
              </span>
            </CardFooter>
          </Card>
        </div>
      </section>
      <Toaster position="top-right" />
    </>
  );
}