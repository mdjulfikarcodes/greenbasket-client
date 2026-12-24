import {
  GroceryAssistantError,
  requestGroceryAssistant,
} from "@/lib/grocery-assistant";
import type { GroceryAssistantData } from "@/types/assistant";

/**
 * Sends one message to POST /api/ai/grocery-assistant for the signed-in
 * customer. The Better Auth session cookie is forwarded with
 * `credentials: "include"`; no customer ID, API key, or other secret is sent.
 */
export function sendGroceryAssistantMessage(
  message: string
): Promise<GroceryAssistantData> {
  const baseUrl =
    process.env.NEXT_PUBLIC_API_URL?.trim().replace(/\/+$/, "") ?? "";

  if (!baseUrl) {
    return Promise.reject(
      new GroceryAssistantError(
        "The backend API URL is not configured.",
        "CONFIGURATION"
      )
    );
  }

  return requestGroceryAssistant(message, { baseUrl });
}
