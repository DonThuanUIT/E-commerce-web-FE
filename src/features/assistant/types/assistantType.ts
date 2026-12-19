import type { ProductSummary } from '../../catalog/types/catalogType';

/** Author of a conversation message: the shopper or the AI assistant. */
export type AssistantRole = 'user' | 'assistant';

/** One message exchanged with `POST /api/v1/assistant/chat` (US-29). */
export interface AssistantMessage {
  /** Who wrote the message. */
  role: AssistantRole;
  /** Message text, at most {@link ASSISTANT_MAX_MESSAGE_LENGTH} characters. */
  content: string;
}

/** Request body of the chat endpoint: the conversation so far, oldest first. */
export interface AssistantChatPayload {
  /** 1–20 messages; the last one must come from the user. */
  messages: AssistantMessage[];
}

/** Successful chat response payload. */
export interface AssistantReply {
  /** Assistant answer; may contain simple Markdown (bold, lists). */
  reply: string;
  /** Active catalog products mentioned in the answer, shown as cards; may be empty. */
  products: ProductSummary[];
}

/** A message rendered in the chat panel and kept for the browser session. */
export interface AssistantChatEntry extends AssistantMessage {
  /** Stable client-side identifier used as the React key. */
  id: string;
  /** Product cards attached to an assistant answer; empty for user messages. */
  products: ProductSummary[];
}

/** Longest message accepted by the backend contract. */
export const ASSISTANT_MAX_MESSAGE_LENGTH = 2000;

/** Most messages sent per request; older ones are dropped from the request only. */
export const ASSISTANT_MAX_HISTORY = 20;
