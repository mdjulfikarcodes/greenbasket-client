import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for POST /api/categories, the ADMIN-only category
// creation endpoint (see src/lib/backend-proxy.ts). The backend's
// requireAuth + requireAdmin checks remain authoritative. Public GET
// category requests remain direct and are not proxied here.
export async function POST(request: Request) {
  return proxyBackendRequest(request, "/categories");
}
