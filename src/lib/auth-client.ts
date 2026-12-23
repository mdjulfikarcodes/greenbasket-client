import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

// The Better Auth server now runs inside this Next.js app, so the client
// defaults to the same origin (/api/auth) when no public base URL is set.
const authBaseUrl = process.env.NEXT_PUBLIC_AUTH_BASE_URL?.replace(/\/+$/, "");

export const authClient = createAuthClient({
  ...(authBaseUrl ? { baseURL: authBaseUrl } : {}),
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    inferAdditionalFields({
      user: {
        role: {
          type: "string",
          required: false,
        },
      },
    }),
  ],
});

export const {
  signIn,
  signUp,
  signOut,
  updateUser,
  useSession,
  getSession,
  requestPasswordReset,
  resetPassword,
} = authClient;
