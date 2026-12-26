import { requestGroceryAssistant } from "@/lib/grocery-assistant";
import type { GroceryAssistantData } from "@/types/assistant";

/**
 * Sends one message to the same-origin Next.js proxy route
 * POST /api/ai/grocery-assistant (see src/lib/backend-proxy.ts), which
 * forwards the signed-in customer's session cookie to the backend. No
 * customer ID, API key, or other secret is sent.
 */
export function sendGroceryAssistantMessage(
  message: string
): Promise<GroceryAssistantData> {
  return requestGroceryAssistant(message, { baseUrl: "/api" });
}
