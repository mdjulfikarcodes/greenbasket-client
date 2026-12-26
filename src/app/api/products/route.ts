import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for POST /api/products (see src/lib/backend-proxy.ts).
// Product creation requires an authenticated ADMIN or STORE_MANAGER session;
// the backend's requireAuth + requireRoles checks and Store Manager store
// ownership assignment remain authoritative. Public product GET requests are
// unchanged and are not proxied here.
export async function POST(request: Request) {
  return proxyBackendRequest(request, "/products");
}
