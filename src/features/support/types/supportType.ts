import { msg } from '../../../shared/i18n/language.ts';
export type SupportTicketStatus =
  'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';

export interface SupportPage<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface CreateSupportTicketPayload {
  name?: string;
  email?: string;
  orderCode?: string;
  subject: string;
  message: string;
}

export interface CreatedSupportTicket {
  id: string;
  ticketCode: string;
  status: SupportTicketStatus;
  contactEmail: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  subject: string;
  status: SupportTicketStatus;
  orderId: string | null;
  orderCode: string | null;
  createdAt: string;
  lastMessageAt: string;
}

export interface SupportMessage {
  id: string;
  fromStaff: boolean;
  body: string;
  createdAt: string;
}

export interface SupportTicketDetail {
  ticket: SupportTicket;
  messages: SupportMessage[];
}

export const SUPPORT_STATUS_META: Record<
  SupportTicketStatus,
  { label: string; badgeClass: string }
> = {
  OPEN: {
    label: msg('New'),
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
  },
  IN_PROGRESS: {
    label: msg('Processing'),
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  RESOLVED: {
    label: msg('Resolved'),
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  CLOSED: {
    label: msg('Closed'),
    badgeClass: 'border-zinc-200 bg-zinc-100 text-zinc-600',
  },
};
