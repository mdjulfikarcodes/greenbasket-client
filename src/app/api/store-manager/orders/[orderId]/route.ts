import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/store-manager/orders/:orderId, the
// STORE_MANAGER-only assigned-store order details (see
// src/lib/backend-proxy.ts). The backend's requireAuth +
// requireRoles("STORE_MANAGER") checks remain authoritative.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;

  return proxyBackendRequest(
    request,
    `/store-manager/orders/${encodeURIComponent(orderId)}`
  );
}
