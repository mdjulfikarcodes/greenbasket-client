import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for GET /api/cart (see src/lib/backend-proxy.ts).
export async function GET(request: Request) {
  return proxyBackendRequest(request, "/cart");
}
