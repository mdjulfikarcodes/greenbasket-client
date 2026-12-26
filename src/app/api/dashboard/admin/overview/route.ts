import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/dashboard/admin/overview
// (see src/lib/backend-proxy.ts). The backend's requireAdmin check
// remains authoritative.
export async function GET(request: Request) {
  return proxyBackendRequest(request, "/dashboard/admin/overview");
}
