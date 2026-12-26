import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for POST /api/payments/init, the authenticated
// payment-initialization endpoint (see src/lib/backend-proxy.ts).
// The public SSLCommerz callbacks (/api/payments/success|fail|cancel|ipn)
// are intentionally NOT proxied; they keep calling the backend directly.
export async function POST(request: Request) {
  return proxyBackendRequest(request, "/payments/init");
}
