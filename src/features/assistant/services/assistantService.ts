import { axiosInstance } from '../../../config/axios.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import type {
  AssistantChatPayload,
  AssistantReply,
} from '../types/assistantType';

const CHAT_URL = '/v1/assistant/chat';

/** A reply may need several model and catalog round trips, so allow well beyond the 10 s default. */
export const ASSISTANT_REQUEST_TIMEOUT_MS = 120_000;

/** Storefront AI assistant API (`/api/v1/assistant`, US-29). */
export const assistantService = {
  /**
   * Sends the conversation and returns the assistant's next answer.
   *
   * @param {AssistantChatPayload} payload Conversation ending with a user message.
   * @returns {Promise<AssistantReply>} Reply text and the products it mentions.
   * @throws {ApiRequestError} When the server rejects the request (400, 429, 503) or the network fails.
   */
  async chat(payload: AssistantChatPayload): Promise<AssistantReply> {
    const response = await axiosInstance.post<ApiResponse<AssistantReply>>(
      CHAT_URL,
      payload,
      { timeout: ASSISTANT_REQUEST_TIMEOUT_MS },
    );
    const body = response.data;
    if (body?.success && body.data) {
      return { reply: body.data.reply, products: body.data.products ?? [] };
    }
    throw new Error(
      body?.error?.message || 'Trợ lý AI chưa trả lời được, vui lòng thử lại.',
    );
  },
};
