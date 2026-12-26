import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for PATCH /api/admin/store-managers/:id/deactivate
// (see src/lib/backend-proxy.ts). The backend's requireAdmin check
// remains authoritative.
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ storeManagerId: string }> }
) {
  const { storeManagerId } = await params;

  return proxyBackendRequest(
    request,
    `/admin/store-managers/${encodeURIComponent(storeManagerId)}/deactivate`
  );
}
