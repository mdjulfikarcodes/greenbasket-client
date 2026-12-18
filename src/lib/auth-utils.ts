import { getDashboardPathForRole } from "@/lib/roles";

export type UserRole = "NORMAL_USER" | "STORE_MANAGER";

export type FieldErrors<TField extends string> = Partial<Record<TField, string>>;

export type LoginField = "email" | "password";

export type RegisterField =
  | "fullName"
  | "email"
  | "photoUrl"
  | "password"
  | "role";

export interface LoginFormValues {
  email: string;
  password: string;
}

export interface RegisterFormValues {
  fullName: string;
  email: string;
  photoUrl: string;
  password: string;
  role: UserRole;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const AUTH_PAGES = ["/login", "/register"];

function validateEmail(email: string): string | undefined {
  const trimmed = email.trim();

  if (!trimmed) {
    return "Email is required.";
  }

  if (!EMAIL_PATTERN.test(trimmed)) {
    return "Enter a valid email address.";
  }

  return undefined;
}

export function validateLoginForm(
  values: LoginFormValues
): FieldErrors<LoginField> {
  const errors: FieldErrors<LoginField> = {};

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  if (!values.password) {
    errors.password = "Password is required.";
  }

  return errors;
}

export function validateRegisterForm(
  values: RegisterFormValues
): FieldErrors<RegisterField> {
  const errors: FieldErrors<RegisterField> = {};

  if (!values.fullName.trim()) {
    errors.fullName = "Full name is required.";
  }

  const emailError = validateEmail(values.email);
  if (emailError) {
    errors.email = emailError;
  }

  const photoUrl = values.photoUrl.trim();
  if (!photoUrl) {
    errors.photoUrl = "Photo URL is required.";
  } else {
    try {
      const parsedUrl = new URL(photoUrl);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        errors.photoUrl = "Photo URL must start with http:// or https://.";
      }
    } catch {
      errors.photoUrl = "Enter a valid photo URL.";
    }
  }

  if (!values.password) {
    errors.password = "Password is required.";
  } else {
    const missingRequirements: string[] = [];

    if (values.password.length < 6) {
      missingRequirements.push("at least 6 characters");
    }
    if (!/[A-Z]/.test(values.password)) {
      missingRequirements.push("one uppercase letter");
    }
    if (!/[a-z]/.test(values.password)) {
      missingRequirements.push("one lowercase letter");
    }

    if (missingRequirements.length > 0) {
      errors.password = `Password must contain ${missingRequirements.join(", ")}.`;
    }
  }

  if (values.role !== "NORMAL_USER" && values.role !== "STORE_MANAGER") {
    errors.role = "Select an account role.";
  }

  return errors;
}

export function getSafeRedirectPath(
  value: string | null | undefined
): string | null {
  const trimmed = value?.trim();

  if (!trimmed) {
    return null;
  }

  // Only allow local application paths, never absolute or protocol-relative URLs.
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return null;
  }

  const pathname = trimmed.split(/[?#]/, 1)[0];
  if (AUTH_PAGES.includes(pathname)) {
    return null;
  }

  return trimmed;
}

export function getRequestedRedirect(search: string): string | null {
  const params = new URLSearchParams(search);
  const candidate =
    params.get("redirect") ?? params.get("callbackURL") ?? params.get("callbackUrl");

  return getSafeRedirectPath(candidate);
}

export function getRoleHomePath(role: unknown): string {
  return getDashboardPathForRole(role) ?? "/";
}

export function getAuthErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;

    for (const key of ["message", "statusText", "error"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }

  return fallback;
}
