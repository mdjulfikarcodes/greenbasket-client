import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/admin/store-managers, the ADMIN-only
// store manager list (see src/lib/backend-proxy.ts). The backend's
// requireAdmin check remains authoritative.
export async function GET(request: Request) {
  // Forward only the allowlisted pagination params the backend accepts
  // for the store manager list (page/limit); all other params are dropped.
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();

  for (const key of ["page", "limit"] as const) {
    const value = searchParams.get(key);

    if (value !== null) {
      query.set(key, value);
    }
  }

  const queryString = query.toString();

  return proxyBackendRequest(
    request,
    queryString ? `/admin/store-managers?${queryString}` : "/admin/store-managers"
  );
}
