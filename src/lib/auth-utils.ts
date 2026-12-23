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

export type ForgotPasswordField = "email";

export type ResetPasswordField = "password" | "confirmPassword";

export interface ForgotPasswordFormValues {
  email: string;
}

export interface ResetPasswordFormValues {
  password: string;
  confirmPassword: string;
}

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

export function getPasswordValidationError(
  password: string
): string | undefined {
  if (!password) {
    return "Password is required.";
  }

  const missingRequirements: string[] = [];

  if (password.length < 6) {
    missingRequirements.push("at least 6 characters");
  }
  if (!/[A-Z]/.test(password)) {
    missingRequirements.push("one uppercase letter");
  }
  if (!/[a-z]/.test(password)) {
    missingRequirements.push("one lowercase letter");
  }

  if (missingRequirements.length > 0) {
    return `Password must contain ${missingRequirements.join(", ")}.`;
  }

  return undefined;
}

export function validateForgotPasswordForm(
  values: ForgotPasswordFormValues
): FieldErrors<ForgotPasswordField> {
  const errors: FieldErrors<ForgotPasswordField> = {};
  const emailError = validateEmail(values.email);

  if (emailError) {
    errors.email = emailError;
  }

  return errors;
}

export function validateResetPasswordForm(
  values: ResetPasswordFormValues
): FieldErrors<ResetPasswordField> {
  const errors: FieldErrors<ResetPasswordField> = {};
  const passwordError = getPasswordValidationError(values.password);

  if (passwordError) {
    errors.password = passwordError;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match.";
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

  const passwordError = getPasswordValidationError(values.password);
  if (passwordError) {
    errors.password = passwordError;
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

export function getOAuthErrorMessage(errorCode: string | null | undefined): string {
  switch (errorCode) {
    case "access_denied":
      return "Google sign-in was cancelled.";
    case "ACCOUNT_DEACTIVATED":
      return "This store manager account has been deactivated. Contact an administrator.";
    case "account_not_linked":
      return "An account with this email already exists. Sign in with your email and password instead.";
    case "account_already_linked_to_different_user":
      return "This Google account is already linked to another GreenBasket account.";
    case "email_not_found":
    case "email_not_verified":
    case "email_does_not_match":
      return "Google did not provide a verified email address for this account. Please try again with a different Google account.";
    case "state_not_found":
    case "state_mismatch":
    case "invalid_callback_request":
      return "Your Google sign-in session expired or could not be verified. Please try again.";
    case "INVALID_ROLE":
      return "The selected account role is not valid for Google sign-in. Choose Normal User or Store Manager and try again.";
    case "ROLE_CHANGE_NOT_ALLOWED":
      return "Your account role cannot be changed through Google sign-in. Sign in with the account's existing role instead.";
    default:
      return "Google sign-in could not be completed. Please try again.";
  }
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
