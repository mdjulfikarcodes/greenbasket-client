import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/admin/transactions/:transactionId, the
// ADMIN-only transaction details (see src/lib/backend-proxy.ts). The
// backend's requireAdmin check remains authoritative.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ transactionId: string }> }
) {
  const { transactionId } = await params;

  return proxyBackendRequest(
    request,
    `/admin/transactions/${encodeURIComponent(transactionId)}`
  );
}
