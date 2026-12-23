import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios.ts';
import type { SupportPage } from '../../support/types/supportType';
import type {
  AdminSupportAction,
  AdminSupportDetail,
  AdminSupportQuery,
  AdminSupportTicket,
  SupportAssignee,
} from '../types/adminSupportType';

const BASE_URL = '/v1/admin/support';

const ACTION_REQUESTS = {
  reply: { method: 'post', path: 'messages' },
  status: { method: 'put', path: 'status' },
  assign: { method: 'put', path: 'assignee' },
} as const;

function unwrap<T>(response: { data: ApiResponse<T> }, fallback: string): T {
  if (response.data?.success && response.data.data) return response.data.data;
  throw new Error(response.data?.error?.message || fallback);
}

/** Staff support desk API (`/api/v1/admin/support`, US-28). */
export const adminSupportService = {
  async getTickets(
    query: AdminSupportQuery,
    signal?: AbortSignal,
  ): Promise<SupportPage<AdminSupportTicket>> {
    const response = await staffAxios.get<
      ApiResponse<SupportPage<AdminSupportTicket>>
    >(`${BASE_URL}/tickets`, {
      params: {
        ...query,
        q: query.q?.trim() || undefined,
        status: query.status || undefined,
      },
      signal,
    });
    return unwrap(response, msg('Could not load tickets.'));
  },

  async getTicket(
    ticketId: string,
    signal?: AbortSignal,
  ): Promise<AdminSupportDetail> {
    const response = await staffAxios.get<ApiResponse<AdminSupportDetail>>(
      `${BASE_URL}/tickets/${encodeURIComponent(ticketId)}`,
      { signal },
    );
    return unwrap(response, msg('Could not load ticket.'));
  },

  async getAssignees(signal?: AbortSignal): Promise<SupportAssignee[]> {
    const response = await staffAxios.get<ApiResponse<SupportAssignee[]>>(
      `${BASE_URL}/assignees`,
      { signal },
    );
    return unwrap(response, msg('Could not load staff.'));
  },

  async process({
    ticketId,
    action,
    body,
  }: { ticketId: string } & AdminSupportAction): Promise<AdminSupportDetail> {
    const { method, path } = ACTION_REQUESTS[action];
    const response = await staffAxios[method]<ApiResponse<AdminSupportDetail>>(
      `${BASE_URL}/tickets/${encodeURIComponent(ticketId)}/${path}`,
      body,
    );
    return unwrap(response, msg('Could not update ticket.'));
  },
};
