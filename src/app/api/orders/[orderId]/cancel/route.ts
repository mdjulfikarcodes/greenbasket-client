import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for PATCH /api/orders/:orderId/cancel
// (see src/lib/backend-proxy.ts).
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;

  return proxyBackendRequest(
    request,
    `/orders/${encodeURIComponent(orderId)}/cancel`
  );
}
