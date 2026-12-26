import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for PATCH /api/stores/:storeId, the ADMIN-only store
// assignment endpoint (see src/lib/backend-proxy.ts). The backend's
// requireAdmin check and store manager assignment validation remain
// authoritative.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ storeId: string }> }
) {
  const { storeId } = await params;

  return proxyBackendRequest(
    request,
    `/stores/${encodeURIComponent(storeId)}`
  );
}
