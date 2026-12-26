import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxies for PATCH/DELETE /api/categories/:categoryId, the
// ADMIN-only category update/delete endpoints (see
// src/lib/backend-proxy.ts). The backend's requireAuth + requireAdmin checks
// remain authoritative.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  const { categoryId } = await params;

  return proxyBackendRequest(
    request,
    `/categories/${encodeURIComponent(categoryId)}`
  );
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ categoryId: string }> }
) {
  const { categoryId } = await params;

  return proxyBackendRequest(
    request,
    `/categories/${encodeURIComponent(categoryId)}`
  );
}
