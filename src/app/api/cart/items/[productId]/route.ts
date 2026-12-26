import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxies for PATCH/DELETE /api/cart/items/:productId
// (see src/lib/backend-proxy.ts).
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;

  return proxyBackendRequest(
    request,
    `/cart/items/${encodeURIComponent(productId)}`
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;

  return proxyBackendRequest(
    request,
    `/cart/items/${encodeURIComponent(productId)}`
  );
}
