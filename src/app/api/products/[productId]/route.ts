import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxies for PATCH/DELETE /api/products/:productId. Both
// require an authenticated ADMIN or STORE_MANAGER session; the backend's
// requireAuth + requireRoles checks and Store Manager assigned-store
// ownership checks remain authoritative (see src/lib/backend-proxy.ts).
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;

  return proxyBackendRequest(
    request,
    `/products/${encodeURIComponent(productId)}`
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ productId: string }> }
) {
  const { productId } = await params;

  return proxyBackendRequest(
    request,
    `/products/${encodeURIComponent(productId)}`
  );
}
