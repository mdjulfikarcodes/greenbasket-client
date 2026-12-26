// Server-only same-origin proxy for authenticated backend endpoints
// (customer cart, orders, payment initiation, and dashboard overviews).
//
// Better Auth runs on this (frontend) origin and sets its session cookie
// for this host only. In production the Express backend lives on a
// different host, so the browser never sends that cookie on direct
// cross-origin requests and the backend verifier, which forwards the
// Cookie header to /api/auth/get-session, correctly returns 401.
// The browser therefore calls same-origin route handlers instead, and
// this helper forwards the original Cookie header server-to-server to
// the backend. The backend remains authoritative for session expiry,
// role checks, and payload validation. Never import this from client code.
//
// Each call makes exactly one backend attempt (no automatic retries), so
// a timed-out POST /api/orders is never silently resubmitted; the
// checkout UI's pending-order retry reuses the created order for payment
// initiation instead of creating another order.

const BACKEND_PROXY_TIMEOUT_MS = 15_000;
const METHODS_WITH_BODY = new Set(["POST", "PATCH", "PUT"]);

// API_URL (server-only, optional) overrides NEXT_PUBLIC_API_URL; both use
// the existing convention of including the backend's "/api" suffix. An
// unset, empty, or whitespace-only API_URL falls back to
// NEXT_PUBLIC_API_URL so a blank server variable in a hosting dashboard
// cannot silently break proxying when the public URL is configured.
function readBackendBaseUrl(): string | null {
  const candidates = [process.env.API_URL, process.env.NEXT_PUBLIC_API_URL];
  const value = candidates
    .map((candidate) => candidate?.trim().replace(/\/+$/, ""))
    .find((candidate) => Boolean(candidate));

  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return value;
  } catch {
    return null;
  }
}

function proxyJsonError(status: number, message: string): Response {
  return Response.json(
    { status: "error", message },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

export async function proxyBackendRequest(
  request: Request,
  backendPath: string
): Promise<Response> {
  const baseUrl = readBackendBaseUrl();

  if (!baseUrl) {
    return proxyJsonError(500, "Service is temporarily unavailable.");
  }

  // Browser same-origin fetches always send a matching Origin for these
  // state-changing methods; reject mismatched origins. Requests without
  // an Origin (non-browser callers) are left to the backend auth checks.
  const origin = request.headers.get("origin");

  if (origin) {
    let isSameOrigin = false;

    try {
      isSameOrigin = new URL(origin).origin === new URL(request.url).origin;
    } catch {
      isSameOrigin = false;
    }

    if (!isSameOrigin) {
      return proxyJsonError(
        403,
        "You do not have permission to perform this action."
      );
    }
  }

  const method = request.method.toUpperCase();
  const hasBody = METHODS_WITH_BODY.has(method);
  const headers: Record<string, string> = { Accept: "application/json" };

  // Forward only the session credentials the backend verifier needs.
  // The header value is never logged or returned to the browser.
  const cookie = request.headers.get("cookie");

  if (cookie) {
    headers.Cookie = cookie;
  }

  let body: string | undefined;

  if (hasBody) {
    const contentType = request.headers.get("content-type");

    if (contentType) {
      headers["Content-Type"] = contentType;
    }

    body = await request.text();
  }

  let backendResponse: Response;

  try {
    backendResponse = await fetch(`${baseUrl}${backendPath}`, {
      method,
      headers,
      ...(hasBody ? { body } : {}),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(BACKEND_PROXY_TIMEOUT_MS),
    });
  } catch {
    return proxyJsonError(
      502,
      "Unable to reach the GreenBasket API. Please check your connection and try again."
    );
  }

  const responseHeaders = new Headers({ "Cache-Control": "no-store" });
  const contentType = backendResponse.headers.get("content-type");

  responseHeaders.set(
    "Content-Type",
    contentType ?? "application/json"
  );

  // Preserve the backend status and body exactly (401/403/404/409 all
  // carry meanings the client already maps, and the payment-init body
  // carries the gateway redirect the client validates before navigating).
  // Hop-by-hop headers and any backend Set-Cookie are not forwarded.
  const responseBody = await backendResponse.text();

  return new Response(responseBody || null, {
    status: backendResponse.status,
    headers: responseHeaders,
  });
}
