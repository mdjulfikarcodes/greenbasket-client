import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxies for GET/POST /api/orders (see src/lib/backend-proxy.ts).
export async function GET(request: Request) {
  // Forward only the allowlisted pagination params the backend accepts
  // for the customer order list (page/limit); all other params are dropped.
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
    queryString ? `/orders?${queryString}` : "/orders"
  );
}

export async function POST(request: Request) {
  return proxyBackendRequest(request, "/orders");
}
