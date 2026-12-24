"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import {
  ASSISTANT_DEFAULT_ERROR_MESSAGE,
  GroceryAssistantError,
} from "@/lib/grocery-assistant";
import { sendGroceryAssistantMessage } from "@/services/assistant";
import type { AssistantChatMessage } from "@/types/assistant";

export interface AssistantRequestError {
  message: string;
  code: string | null;
  status?: number;
  failedMessage: string;
}

let assistantMessageSequence = 0;

function createAssistantMessageId(): string {
  assistantMessageSequence += 1;
  return `assistant-message-${Date.now()}-${assistantMessageSequence}`;
}

export interface GroceryAssistantState {
  messages: AssistantChatMessage[];
  isSending: boolean;
  error: AssistantRequestError | null;
  sendMessage: (message: string) => void;
  retry: () => void;
}

/**
 * Keeps the in-page conversation (user + assistant messages and recommended
 * products) for as long as the assistant page remains open. No database
 * persistence is performed. A synchronous ref guard plus the `isSending`
 * state prevent duplicate submissions while a request is pending.
 */
export function useGroceryAssistant(): GroceryAssistantState {
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<AssistantRequestError | null>(null);
  const isSendingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const runRequest = useCallback(
    async (rawMessage: string, appendUserMessage: boolean) => {
      if (isSendingRef.current) {
        return;
      }

      const message = rawMessage.trim();

      if (message.length === 0) {
        return;
      }

      isSendingRef.current = true;
      setIsSending(true);
      setError(null);

      if (appendUserMessage) {
        setMessages((current) => [
          ...current,
          {
            id: createAssistantMessageId(),
            role: "user",
            content: message,
            needsClarification: false,
            recommendedProducts: [],
          },
        ]);
      }

      try {
        const result = await sendGroceryAssistantMessage(message);

        if (!isMountedRef.current) {
          return;
        }

        setMessages((current) => [
          ...current,
          {
            id: createAssistantMessageId(),
            role: "assistant",
            content: result.message,
            needsClarification: result.needsClarification,
            recommendedProducts: result.recommendedProducts,
          },
        ]);
      } catch (caughtError) {
        if (!isMountedRef.current) {
          return;
        }

        const isAssistantError = caughtError instanceof GroceryAssistantError;

        setError({
          message: isAssistantError
            ? caughtError.message
            : ASSISTANT_DEFAULT_ERROR_MESSAGE,
          code: isAssistantError ? caughtError.code : null,
          status: isAssistantError ? caughtError.status : undefined,
          failedMessage: message,
        });
      } finally {
        isSendingRef.current = false;

        if (isMountedRef.current) {
          setIsSending(false);
        }
      }
    },
    []
  );

  const sendMessage = useCallback(
    (message: string) => {
      void runRequest(message, true);
    },
    [runRequest]
  );

  const retry = useCallback(() => {
    if (!error || isSendingRef.current) {
      return;
    }

    void runRequest(error.failedMessage, false);
  }, [error, runRequest]);

  return { messages, isSending, error, sendMessage, retry };
}
