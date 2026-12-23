// Server-only helper for Google OAuth configuration.
// Never import this module from client components. Only the boolean
// availability result is passed to client components as a prop.

function readOptionalEnv(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

let warnedPartialGoogleConfig = false;

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
}

export function getGoogleOAuthConfig(): GoogleOAuthConfig | null {
  const clientId = readOptionalEnv("GOOGLE_CLIENT_ID");
  const clientSecret = readOptionalEnv("GOOGLE_CLIENT_SECRET");

  if (
    Boolean(clientId) !== Boolean(clientSecret) &&
    !warnedPartialGoogleConfig
  ) {
    warnedPartialGoogleConfig = true;
    console.warn(
      "[auth] Google OAuth is disabled because both GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are required.",
    );
  }

  if (!clientId || !clientSecret) {
    return null;
  }

  return { clientId, clientSecret };
}

export function isGoogleOAuthConfigured(): boolean {
  return getGoogleOAuthConfig() !== null;
}
