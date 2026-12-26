import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { nextCookies } from "better-auth/next-js";
import { APIError, betterAuth, type StandardSchemaV1 } from "better-auth";
import {
  addOAuthServerContext,
  createAuthMiddleware,
  getOAuthState,
} from "better-auth/api";
import { ObjectId } from "mongodb";

import { getGoogleOAuthConfig } from "@/lib/auth-config";
import {
  ensureDatabaseConnection,
  getDb,
  getMongoClient,
} from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";

// Server-only Better Auth configuration hosted by Next.js.
// This mirrors the previous Express backend configuration in
// greenbasket-server/src/lib/auth.ts (same secret, database, collection
// names, role rules, and hooks) so existing users/sessions stay valid.
// Never import this module from client components.

const AUTH_USER_COLLECTION = "user";
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

interface AuthUserActivationRecord {
  _id: ObjectId;
  role?: unknown;
  isActive?: unknown;
}

function parseAuthUserId(value: unknown): ObjectId | null {
  if (value instanceof ObjectId) {
    return value;
  }

  if (
    typeof value === "string" &&
    OBJECT_ID_PATTERN.test(value) &&
    ObjectId.isValid(value)
  ) {
    return new ObjectId(value);
  }

  return null;
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function readOptionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function readHttpUrl(name: string, value: string): string {
  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be a valid http(s) URL.`);
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`${name} must use the http or https protocol.`);
  }

  return value.replace(/\/+$/, "");
}

// Publicly self-registrable roles. ADMIN is intentionally excluded so
// public registration can never create an administrator account.
export const PUBLIC_USER_ROLES = ["NORMAL_USER", "STORE_MANAGER"] as const;

export type PublicUserRole = (typeof PUBLIC_USER_ROLES)[number];

export const DEFAULT_USER_ROLE: PublicUserRole = "NORMAL_USER";

export function isPublicUserRole(value: unknown): value is PublicUserRole {
  return (
    typeof value === "string" &&
    (PUBLIC_USER_ROLES as readonly string[]).includes(value)
  );
}

const roleInputValidator: StandardSchemaV1<string, string> = {
  "~standard": {
    version: 1,
    vendor: "greenbasket",
    validate(value) {
      if (isPublicUserRole(value)) {
        return { value };
      }

      return {
        issues: [
          {
            message: "Role must be either NORMAL_USER or STORE_MANAGER.",
          },
        ],
      };
    },
  },
};

const nodeEnv = readOptionalEnv("NODE_ENV") ?? "development";
const isProduction = nodeEnv === "production";

const betterAuthUrl = readHttpUrl(
  "BETTER_AUTH_URL",
  readOptionalEnv("BETTER_AUTH_URL") ??
    readOptionalEnv("NEXT_PUBLIC_AUTH_BASE_URL") ??
    "http://localhost:3000",
);

const betterAuthSecret = readRequiredEnv("BETTER_AUTH_SECRET");

if (betterAuthSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be at least 32 characters long.");
}

// The auth server now lives in the frontend origin, so the frontend
// origin is trusted by default. CLIENT_URL can add an extra trusted
// origin (e.g. a preview deployment) without code changes.
const trustedOrigins = [
  ...new Set(
    [betterAuthUrl, readOptionalEnv("CLIENT_URL")]
      .filter((value): value is string => Boolean(value))
      .map((value) => new URL(readHttpUrl("trusted origin", value)).origin),
  ),
];

const googleOAuthConfig = getGoogleOAuthConfig();

export const isGoogleAuthEnabled = googleOAuthConfig !== null;

// Wrap every async adapter operation so it first ensures the shared MongoDB
// connection is established (and can recover from a previously failed
// serverless connect attempt). Validation that happens before a database
// operation (origin check, email/password format, etc.) still runs in Better
// Auth without touching MongoDB.
const MONGO_ADAPTER_DB_METHODS = new Set([
  "create",
  "findOne",
  "findMany",
  "count",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
  "consumeOne",
  "incrementOne",
  "transaction",
  "createSchema",
]);

function createResilientMongoAdapter(): ReturnType<typeof mongodbAdapter> {
  const adapterFactory = mongodbAdapter(getDb(), {
    client: getMongoClient(),
    // Standalone/local MongoDB deployments do not support multi-document transactions.
    transaction: false,
  });

  return (options) => {
    const adapter = adapterFactory(options);

    return new Proxy(adapter, {
      get(target, property, receiver) {
        const value = Reflect.get(target, property, receiver);

        if (
          typeof value !== "function" ||
          typeof property !== "string" ||
          !MONGO_ADAPTER_DB_METHODS.has(property)
        ) {
          return typeof value === "function" ? value.bind(target) : value;
        }

        return async (...args: unknown[]) => {
          await ensureDatabaseConnection();
          return (value as (...methodArgs: unknown[]) => Promise<unknown>).apply(
            target,
            args
          );
        };
      },
    });
  };
}

export const auth = betterAuth({
  baseURL: betterAuthUrl,
  basePath: "/api/auth",
  secret: betterAuthSecret,
  trustedOrigins,
  database: createResilientMongoAdapter(),
  emailAndPassword: {
    enabled: true,
    // Matches the minimum password length validated by the frontend.
    minPasswordLength: 6,
    maxPasswordLength: 128,
    // Reset tokens expire after one hour; the email copy states the same limit.
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      await sendPasswordResetEmail({ to: user.email, url });
    },
  },
  socialProviders: {
    ...(googleOAuthConfig
      ? {
          google: {
            clientId: googleOAuthConfig.clientId,
            clientSecret: googleOAuthConfig.clientSecret,
          },
        }
      : {}),
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: DEFAULT_USER_ROLE,
        input: true,
        validator: {
          input: roleInputValidator,
        },
      },
      isActive: {
        type: "boolean",
        required: false,
        defaultValue: true,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const explicitRole = (user as { role?: unknown }).role;
          let role: PublicUserRole = DEFAULT_USER_ROLE;

          // Better Auth applies the schema defaultValue for `role` to OAuth
          // provider profiles too, so the role field alone cannot distinguish
          // public sign-up input from the default. Prefer the server-validated
          // role stored in the OAuth state serverContext when present; it is
          // never populated from client-trusted additionalData.
          let oauthRole: unknown;

          try {
            const oauthState = await getOAuthState();
            oauthRole = oauthState?.serverContext?.role;
          } catch {
            oauthRole = undefined;
          }

          if (isPublicUserRole(oauthRole)) {
            role = oauthRole;
          } else if (explicitRole !== undefined) {
            if (!isPublicUserRole(explicitRole)) {
              throw new APIError("BAD_REQUEST", {
                code: "INVALID_ROLE",
                message: "Role must be either NORMAL_USER or STORE_MANAGER.",
              });
            }

            role = explicitRole;
          }

          return { data: { role } };
        },
      },
      update: {
        before: async (user) => {
          if ("role" in user && user.role !== undefined) {
            throw new APIError("BAD_REQUEST", {
              code: "ROLE_CHANGE_NOT_ALLOWED",
              message: "Role cannot be changed after registration.",
            });
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const userId = parseAuthUserId(
            (session as { userId?: unknown }).userId,
          );

          if (!userId) {
            return;
          }

          await ensureDatabaseConnection();

          const user = await getDb()
            .collection<AuthUserActivationRecord>(AUTH_USER_COLLECTION)
            .findOne(
              { _id: userId },
              { projection: { role: 1, isActive: 1 } },
            );

          if (user?.role === "STORE_MANAGER" && user.isActive === false) {
            throw new APIError("FORBIDDEN", {
              code: "ACCOUNT_DEACTIVATED",
              message:
                "This store manager account has been deactivated. Contact an administrator.",
            });
          }
        },
      },
    },
  },
  onAPIError: {
    // Failed OAuth callbacks (including missing/expired state) land on the
    // login page, which shows a user-friendly error instead of an API page.
    errorURL: "/login?oauth=error",
  },
  advanced: {
    useSecureCookies: isProduction,
    defaultCookieAttributes: {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      path: "/",
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-in/social" && ctx.method === "POST") {
        const body = ctx.body as
          | { provider?: unknown; additionalData?: unknown }
          | undefined;

        if (body?.provider === "google") {
          const additionalData = body.additionalData;
          const requestedRole =
            additionalData &&
            typeof additionalData === "object" &&
            !Array.isArray(additionalData)
              ? (additionalData as Record<string, unknown>).role
              : undefined;

          if (
            requestedRole !== undefined &&
            !isPublicUserRole(requestedRole)
          ) {
            throw new APIError("BAD_REQUEST", {
              message: "Role must be either NORMAL_USER or STORE_MANAGER.",
              code: "INVALID_ROLE",
            });
          }

          // Persist the server-validated role in the OAuth state serverContext
          // (not the client-controlled additionalData) so the callback/user
          // creation hook can safely apply it to newly registered users.
          await addOAuthServerContext({
            role: isPublicUserRole(requestedRole)
              ? requestedRole
              : DEFAULT_USER_ROLE,
          });
        }

        return;
      }

      if (ctx.path !== "/reset-password" || ctx.method !== "POST") {
        return;
      }

      // Enforce the same password rules as registration for direct API callers.
      const newPassword = (ctx.body as { newPassword?: unknown } | undefined)
        ?.newPassword;

      if (
        typeof newPassword !== "string" ||
        newPassword.length < 6 ||
        !/[A-Z]/.test(newPassword) ||
        !/[a-z]/.test(newPassword)
      ) {
        throw new APIError("BAD_REQUEST", {
          message:
            "Password must contain at least 6 characters, one uppercase letter, one lowercase letter.",
          code: "INVALID_PASSWORD",
        });
      }
    }),
  },
  plugins: [nextCookies()],
});
