import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/dashboard/store-manager/overview
// (see src/lib/backend-proxy.ts). The backend's STORE_MANAGER role
// check remains authoritative.
export async function GET(request: Request) {
  return proxyBackendRequest(request, "/dashboard/store-manager/overview");
}
