import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/admin/transactions, the ADMIN-only
// transaction list (see src/lib/backend-proxy.ts). The backend's
// requireAdmin check remains authoritative.
export async function GET(request: Request) {
  // Forward only the allowlisted query params the backend accepts for
  // the transaction list (page/limit/paymentStatus); others are dropped.
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();

  for (const key of ["page", "limit", "paymentStatus"] as const) {
    const value = searchParams.get(key);

    if (value !== null) {
      query.set(key, value);
    }
  }

  const queryString = query.toString();

  return proxyBackendRequest(
    request,
    queryString ? `/admin/transactions?${queryString}` : "/admin/transactions"
  );
}
