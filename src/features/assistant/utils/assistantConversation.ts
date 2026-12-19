import { ApiRequestError } from '../../../shared/api/apiRequestError.ts';
import type { ProductSummary } from '../../catalog/types/catalogType';
import {
  ASSISTANT_MAX_HISTORY,
  type AssistantChatEntry,
  type AssistantMessage,
} from '../types/assistantType.ts';

/** sessionStorage key holding the current conversation. */
export const ASSISTANT_STORAGE_KEY = 'cnweb_assistant_conversation';

/** Starter questions offered while the conversation is empty. */
export const ASSISTANT_SUGGESTIONS = [
  'Gợi ý áo thun nam dưới 300.000₫',
  'Mình cao 1m70, nặng 65kg thì mặc size nào?',
  'Chính sách đổi trả thế nào?',
  'Thanh toán bằng cách nào?',
] as const;

/**
 * Builds the request history from the displayed conversation: the most recent
 * {@link ASSISTANT_MAX_HISTORY} messages, starting with a user message as the model expects.
 *
 * @param {AssistantChatEntry[]} entries Displayed messages, oldest first.
 * @returns {AssistantMessage[]} Messages to send; empty when there is nothing to send.
 */
export function toRequestMessages(
  entries: AssistantChatEntry[],
): AssistantMessage[] {
  const recent = entries.slice(-ASSISTANT_MAX_HISTORY);
  const firstUser = recent.findIndex((entry) => entry.role === 'user');
  if (firstUser < 0) return [];
  return recent
    .slice(firstUser)
    .map(({ role, content }) => ({ role, content }));
}

/**
 * Maps a failed chat request to a message for the shopper.
 *
 * @param {unknown} error Error thrown by {@link assistantService.chat}.
 * @returns {string} Vietnamese explanation suited to the failure.
 */
export function getAssistantErrorMessage(error: unknown): string {
  if (error instanceof ApiRequestError) {
    if (error.status === 429) {
      return 'Bạn gửi hơi nhiều tin nhắn, vui lòng đợi vài phút rồi thử lại.';
    }
    if (error.status === 502 || error.status === 503 || error.status === 504) {
      return 'Trợ lý AI tạm thời không khả dụng. Bạn có thể gửi yêu cầu hỗ trợ để được nhân viên tư vấn.';
    }
    if (error.status === 400) {
      return error.message || 'Tin nhắn không hợp lệ, vui lòng kiểm tra lại.';
    }
    if (error.status === 0) {
      return 'Không kết nối được máy chủ, vui lòng kiểm tra mạng và thử lại.';
    }
  }
  return 'Trợ lý AI chưa trả lời được, vui lòng thử lại.';
}

/**
 * Creates a chat entry with a fresh client-side ID.
 *
 * @param {AssistantMessage['role']} role Author of the message.
 * @param {string} content Message text.
 * @param {ProductSummary[]} [products=[]] Product cards for assistant answers.
 * @returns {AssistantChatEntry} Entry ready to render and store.
 */
export function createEntry(
  role: AssistantMessage['role'],
  content: string,
  products: ProductSummary[] = [],
): AssistantChatEntry {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return { id, role, content, products };
}

function isEntry(value: unknown): value is AssistantChatEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    (entry.role === 'user' || entry.role === 'assistant') &&
    typeof entry.content === 'string' &&
    Array.isArray(entry.products)
  );
}

function sessionStore(): Storage | null {
  return typeof window !== 'undefined' &&
    typeof window.sessionStorage !== 'undefined'
    ? window.sessionStorage
    : null;
}

/**
 * Restores the conversation saved for this browser tab, ignoring malformed data.
 *
 * @returns {AssistantChatEntry[]} Saved entries, or an empty list.
 */
export function loadConversation(): AssistantChatEntry[] {
  try {
    const raw = sessionStore()?.getItem(ASSISTANT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isEntry) : [];
  } catch {
    return [];
  }
}

/**
 * Saves the conversation for this browser tab; clears it when empty. Storage errors are ignored.
 *
 * @param {AssistantChatEntry[]} entries Conversation to keep.
 * @returns {void} Nothing; the conversation is written to sessionStorage.
 */
export function saveConversation(entries: AssistantChatEntry[]): void {
  try {
    const store = sessionStore();
    if (!store) return;
    if (entries.length === 0) {
      store.removeItem(ASSISTANT_STORAGE_KEY);
    } else {
      store.setItem(ASSISTANT_STORAGE_KEY, JSON.stringify(entries));
    }
  } catch {
    // Storage may be full or disabled; the conversation still works in memory.
  }
}
