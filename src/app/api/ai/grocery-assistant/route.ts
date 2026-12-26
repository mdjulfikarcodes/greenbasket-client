import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for POST /api/ai/grocery-assistant, the NORMAL_USER-only
// AI grocery assistant endpoint (see src/lib/backend-proxy.ts). The backend's
// requireAuth + requireRoles("NORMAL_USER") checks remain authoritative.
export async function POST(request: Request) {
  return proxyBackendRequest(request, "/ai/grocery-assistant");
}
