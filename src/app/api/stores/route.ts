import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/stores, the ADMIN-only store list used
// for store-assignment data (see src/lib/backend-proxy.ts). The backend's
// requireAdmin check remains authoritative.
export async function GET(request: Request) {
  // Forward only the allowlisted pagination params the backend accepts
  // for the store list (page/limit); all other params are dropped.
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
    queryString ? `/stores?${queryString}` : "/stores"
  );
}

// Same-origin proxy for POST /api/stores, the ADMIN-only store creation
// endpoint. The backend validates the store manager assignment and keeps
// ownership rules authoritative.
export async function POST(request: Request) {
  return proxyBackendRequest(request, "/stores");
}
