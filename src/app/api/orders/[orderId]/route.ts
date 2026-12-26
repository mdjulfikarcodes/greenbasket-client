import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/orders/:orderId
// (see src/lib/backend-proxy.ts).
export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderId: string }> }
) {
  const { orderId } = await params;

  return proxyBackendRequest(
    request,
    `/orders/${encodeURIComponent(orderId)}`
  );
}
