import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for PATCH /api/store-manager/orders/:orderId/status,
// the STORE_MANAGER-only order status transition endpoint (see
// src/lib/backend-proxy.ts). The backend remains authoritative for role and
// assigned-store ownership checks, allowed transitions, stock restoration,
// and payment-status side effects.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;

  return proxyBackendRequest(
    request,
    `/store-manager/orders/${encodeURIComponent(orderId)}/status`
  );
}
