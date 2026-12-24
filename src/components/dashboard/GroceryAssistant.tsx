"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { cn } from "cn";
import {
  Bot,
  Leaf,
  Loader2,
  MessageCircleQuestion,
  RefreshCw,
  SendHorizontal,
  Sparkles,
  TriangleAlert,
  UserRound,
} from "lucide-react";

import { GroceryAssistantProductCard } from "@/components/dashboard/GroceryAssistantProductCard";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useGroceryAssistant } from "@/hooks/useGroceryAssistant";
import { useSession } from "@/lib/auth-client";
import {
  ASSISTANT_MESSAGE_MAX_LENGTH,
  ASSISTANT_PROMPT_SUGGESTIONS,
} from "@/lib/grocery-assistant";
import type { AssistantChatMessage } from "@/types/assistant";

const MESSAGE_INPUT_ID = "grocery-assistant-message";
const MESSAGE_HINT_ID = "grocery-assistant-message-hint";
const SUGGESTIONS_LABEL_ID = "grocery-assistant-suggestions-label";

const textareaClassName =
  "min-h-16 w-full resize-none rounded-xl border border-input bg-transparent px-3 py-2.5 text-sm text-neutral-900 shadow-xs transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function AssistantMessageItem({ message }: { message: AssistantChatMessage }) {
  const isUser = message.role === "user";
  const hasProducts =
    !isUser && message.recommendedProducts.length > 0;

  return (
    <div
      role="listitem"
      className={cn(
        "flex w-full gap-2.5 sm:gap-3",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      {!isUser ? (
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
        >
          <Bot className="size-4" />
        </span>
      ) : null}

      <div
        className={cn(
          "flex min-w-0 flex-col gap-2.5",
          isUser ? "max-w-[85%] items-end" : "flex-1 items-start"
        )}
      >
        <div
          className={cn(
            "rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-xs",
            isUser
              ? "rounded-br-md bg-primary text-primary-foreground"
              : "max-w-full rounded-bl-md bg-neutral-100 text-neutral-800 ring-1 ring-neutral-200/70"
          )}
        >
          <span className="sr-only">
            {isUser ? "You said: " : "GreenBasket Assistant replied: "}
          </span>

          {!isUser && message.needsClarification ? (
            <Badge
              variant="secondary"
              className="mb-2 h-5 gap-1 rounded-full bg-amber-100 px-2 text-[11px] font-semibold text-amber-800"
            >
              <MessageCircleQuestion className="size-3" aria-hidden="true" />
              Clarification needed
            </Badge>
          ) : null}

          <p className="break-words whitespace-pre-wrap">{message.content}</p>
        </div>

        {hasProducts ? (
          <div className="w-full space-y-2.5">
            <p className="text-xs font-semibold tracking-wider text-neutral-500 uppercase">
              Recommended products
            </p>
            <div
              role="list"
              aria-label="Recommended products"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
            >
              {message.recommendedProducts.map((product) => (
                <div key={product.id} role="listitem" className="min-w-0">
                  <GroceryAssistantProductCard product={product} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {isUser ? (
        <span
          aria-hidden="true"
          className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-neutral-200 text-neutral-600"
        >
          <UserRound className="size-4" />
        </span>
      ) : null}
    </div>
  );
}

export function GroceryAssistant() {
  const { data: session } = useSession();
  const { messages, isSending, error, sendMessage, retry } =
    useGroceryAssistant();
  const [input, setInput] = useState("");
  const messageListRef = useRef<HTMLDivElement>(null);
  const trimmedInput = input.trim();
  const canSend = trimmedInput.length > 0 && !isSending;
  const customerFirstName =
    session?.user?.name?.trim().split(/\s+/)[0] ?? "";
  const isWelcomeState = messages.length === 0 && !isSending;

  useEffect(() => {
    const list = messageListRef.current;

    if (!list) {
      return;
    }

    list.scrollTop = list.scrollHeight;
  }, [messages, isSending, error]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSend) {
      return;
    }

    const message = trimmedInput;
    setInput("");
    sendMessage(message);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }

    // Ignore Enter while an IME composition is active (e.g. CJK input).
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }

    event.preventDefault();

    if (!canSend) {
      return;
    }

    event.currentTarget.form?.requestSubmit();
  }

  function handleSuggestion(suggestion: string) {
    if (isSending) {
      return;
    }

    sendMessage(suggestion);
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-1">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          AI Grocery Assistant
        </p>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
          Ask GreenBasket AI
        </h2>
        <p className="text-sm text-neutral-600">
          Get grocery suggestions and meal ideas from available GreenBasket
          products. The assistant cannot change your cart, orders, or account.
        </p>
      </div>

      <Card className="flex h-[min(72vh,760px)] min-h-[520px] flex-col gap-0 overflow-hidden border-0 py-0 shadow-sm ring-1 ring-neutral-200/80">
        <div
          ref={messageListRef}
          role="log"
          aria-live="polite"
          aria-relevant="additions text"
          aria-label="Conversation with the GreenBasket AI grocery assistant"
          tabIndex={0}
          className="min-h-0 flex-1 overflow-y-auto px-4 py-5 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none sm:px-6"
        >
          {isWelcomeState ? (
            <div className="flex h-full flex-col items-center justify-center gap-5 py-2 text-center">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Leaf className="size-6" aria-hidden="true" />
              </span>

              <div className="max-w-lg space-y-2">
                <h3 className="text-lg font-bold tracking-tight text-neutral-900">
                  {customerFirstName
                    ? `Hi ${customerFirstName}, how can I help with your groceries?`
                    : "How can I help with your groceries?"}
                </h3>
                <p className="text-sm leading-relaxed text-neutral-600">
                  Ask for product ideas, budget-friendly picks, or help
                  planning a shopping list. I only recommend available
                  products from the GreenBasket catalogue.
                </p>
              </div>

              <div className="w-full max-w-2xl space-y-2.5">
                <p
                  id={SUGGESTIONS_LABEL_ID}
                  className="text-xs font-semibold tracking-wider text-neutral-500 uppercase"
                >
                  Try asking
                </p>
                <div
                  role="group"
                  aria-labelledby={SUGGESTIONS_LABEL_ID}
                  className="grid gap-2 sm:grid-cols-2"
                >
                  {ASSISTANT_PROMPT_SUGGESTIONS.map((suggestion) => (
                    <Button
                      key={suggestion}
                      type="button"
                      variant="outline"
                      disabled={isSending}
                      onClick={() => handleSuggestion(suggestion)}
                      className="h-auto min-h-11 w-full justify-start gap-2 rounded-xl border-neutral-200 bg-white px-3 py-2.5 text-left text-sm font-medium whitespace-normal text-neutral-700 hover:border-primary/30 hover:bg-primary/5 hover:text-neutral-900"
                    >
                      <Sparkles
                        className="size-4 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <span>{suggestion}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div
              role="list"
              aria-label="Messages"
              className="space-y-5"
            >
              {messages.map((message) => (
                <AssistantMessageItem key={message.id} message={message} />
              ))}
            </div>
          )}

          {isSending ? (
            <div
              role="status"
              aria-live="polite"
              className="mt-5 flex items-start gap-2.5 sm:gap-3"
            >
              <span
                aria-hidden="true"
                className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
              >
                <Bot className="size-4" />
              </span>
              <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-md bg-neutral-100 px-4 py-3 text-sm font-medium text-neutral-600 ring-1 ring-neutral-200/70">
                <Loader2
                  className="size-4 animate-spin text-primary"
                  aria-hidden="true"
                />
                <span>GreenBasket Assistant is thinking...</span>
              </div>
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="border-t border-neutral-200/80 bg-destructive/5 px-4 py-3 sm:px-6">
            <div
              role="alert"
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-2.5">
                <TriangleAlert
                  className="mt-0.5 size-4 shrink-0 text-destructive"
                  aria-hidden="true"
                />
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-neutral-900">
                    The assistant could not answer that request
                  </p>
                  <p className="text-sm text-neutral-600">{error.message}</p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {error.status === 401 ? (
                  <Link
                    href="/login?redirect=%2Fdashboard%2Fcustomer%2Fassistant"
                    className={cn(
                      buttonVariants({ variant: "outline", size: "sm" }),
                      "h-9 border-neutral-200 bg-white"
                    )}
                  >
                    Log in again
                  </Link>
                ) : null}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isSending}
                  onClick={retry}
                  className="h-9 gap-2 border-neutral-200 bg-white"
                >
                  <RefreshCw className="size-3.5" aria-hidden="true" />
                  Retry
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          aria-label="Send a message to the AI grocery assistant"
          className="border-t border-neutral-200/80 bg-white px-4 py-4 sm:px-6"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label
                htmlFor={MESSAGE_INPUT_ID}
                className="text-sm font-semibold text-neutral-800"
              >
                Your message
              </Label>
              <span className="text-xs font-medium text-neutral-500 tabular-nums">
                {input.length} / {ASSISTANT_MESSAGE_MAX_LENGTH}
              </span>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
              <textarea
                id={MESSAGE_INPUT_ID}
                name="message"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                rows={2}
                maxLength={ASSISTANT_MESSAGE_MAX_LENGTH}
                placeholder="Ask about products, meal ideas, or a grocery list..."
                aria-describedby={MESSAGE_HINT_ID}
                className={textareaClassName}
              />

              <Button
                type="submit"
                disabled={!canSend}
                aria-busy={isSending}
                className="h-11 w-full shrink-0 gap-2 rounded-xl px-5 text-sm font-semibold shadow-xs sm:w-auto"
              >
                {isSending ? (
                  <Loader2
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <SendHorizontal className="size-4" aria-hidden="true" />
                )}
                {isSending ? "Sending..." : "Send"}
              </Button>
            </div>

            <p id={MESSAGE_HINT_ID} className="text-xs text-neutral-500">
              Press Enter to send. Press Shift+Enter for a new line. The
              assistant can only help with grocery questions.
            </p>
          </div>
        </form>
      </Card>
    </div>
  );
}
