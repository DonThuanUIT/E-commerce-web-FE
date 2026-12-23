import { msg } from '../../../shared/i18n/language.ts';
import { axiosInstance } from '../../../config/axios.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import type {
  CreatedSupportTicket,
  CreateSupportTicketPayload,
  SupportPage,
  SupportTicket,
  SupportTicketDetail,
} from '../types/supportType';

const BASE_URL = '/v1/support/tickets';

function unwrap<T>(response: { data: ApiResponse<T> }, fallback: string): T {
  if (response.data?.success && response.data.data) return response.data.data;
  throw new Error(response.data?.error?.message || fallback);
}

/** Customer and guest support ticket API (`/api/v1/support/tickets`, US-27). */
export const supportService = {
  async createTicket(
    payload: CreateSupportTicketPayload,
  ): Promise<CreatedSupportTicket> {
    const response = await axiosInstance.post<
      ApiResponse<CreatedSupportTicket>
    >(BASE_URL, payload);
    return unwrap(response, msg('Could not submit request.'));
  },

  async getMyTickets(
    page: number,
    signal?: AbortSignal,
  ): Promise<SupportPage<SupportTicket>> {
    const response = await axiosInstance.get<
      ApiResponse<SupportPage<SupportTicket>>
    >(BASE_URL, { params: { page, size: 10 }, signal });
    return unwrap(response, msg('Could not load tickets.'));
  },

  async getMyTicket(
    ticketId: string,
    signal?: AbortSignal,
  ): Promise<SupportTicketDetail> {
    const response = await axiosInstance.get<ApiResponse<SupportTicketDetail>>(
      `${BASE_URL}/${encodeURIComponent(ticketId)}`,
      { signal },
    );
    return unwrap(response, msg('Could not load ticket.'));
  },

  async sendMessage({
    ticketId,
    message,
  }: {
    ticketId: string;
    message: string;
  }): Promise<SupportTicketDetail> {
    const response = await axiosInstance.post<ApiResponse<SupportTicketDetail>>(
      `${BASE_URL}/${encodeURIComponent(ticketId)}/messages`,
      { message },
    );
    return unwrap(response, msg('Could not send message.'));
  },
};
