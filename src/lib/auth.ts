import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { nextCookies } from "better-auth/next-js";
import { APIError, betterAuth, type StandardSchemaV1 } from "better-auth";
import { ObjectId } from "mongodb";

import { getDb, getMongoClient } from "@/lib/db";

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

const googleClientId = readOptionalEnv("GOOGLE_CLIENT_ID");
const googleClientSecret = readOptionalEnv("GOOGLE_CLIENT_SECRET");

export const isGoogleAuthEnabled = Boolean(googleClientId && googleClientSecret);

if ((googleClientId && !googleClientSecret) || (!googleClientId && googleClientSecret)) {
  console.warn(
    "[auth] Google OAuth is disabled because both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required.",
  );
}

export const auth = betterAuth({
  baseURL: betterAuthUrl,
  basePath: "/api/auth",
  secret: betterAuthSecret,
  trustedOrigins,
  database: mongodbAdapter(getDb(), {
    client: getMongoClient(),
    // Standalone/local MongoDB deployments do not support multi-document transactions.
    transaction: false,
  }),
  emailAndPassword: {
    enabled: true,
    // Matches the minimum password length validated by the frontend.
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  socialProviders: {
    ...(googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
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
          const role = (user as { role?: unknown }).role ?? DEFAULT_USER_ROLE;

          if (!isPublicUserRole(role)) {
            throw new APIError("BAD_REQUEST", {
              message: "Role must be either NORMAL_USER or STORE_MANAGER.",
            });
          }

          return { data: { role } };
        },
      },
      update: {
        before: async (user) => {
          if ("role" in user && user.role !== undefined) {
            throw new APIError("BAD_REQUEST", {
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

          const user = await getDb()
            .collection<AuthUserActivationRecord>(AUTH_USER_COLLECTION)
            .findOne(
              { _id: userId },
              { projection: { role: 1, isActive: 1 } },
            );

          if (user?.role === "STORE_MANAGER" && user.isActive === false) {
            throw new APIError("FORBIDDEN", {
              message:
                "This store manager account has been deactivated. Contact an administrator.",
            });
          }
        },
      },
    },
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
  plugins: [nextCookies()],
});
