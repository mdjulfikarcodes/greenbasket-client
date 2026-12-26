import { proxyBackendRequest } from "@/lib/backend-proxy";

// Same-origin proxy for POST /api/cart/items (see src/lib/backend-proxy.ts).
export async function POST(request: Request) {
  return proxyBackendRequest(request, "/cart/items");
}
