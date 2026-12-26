import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/dashboard/customer/overview
// (see src/lib/backend-proxy.ts). The backend's NORMAL_USER role
// check remains authoritative.
export async function GET(request: Request) {
  return proxyBackendRequest(request, "/dashboard/customer/overview");
}
