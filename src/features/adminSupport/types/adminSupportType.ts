import type {
  SupportMessage,
  SupportTicket,
  SupportTicketStatus,
} from '../../support/types/supportType';

export type SupportScope = 'MINE' | 'UNASSIGNED' | 'ALL';

/** Statuses staff can set; OPEN only exists until the first staff action. */
export type StaffSupportStatus = Exclude<SupportTicketStatus, 'OPEN'>;

export interface AdminSupportTicket extends SupportTicket {
  customerId: string | null;
  contactName: string;
  contactEmail: string;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  awaitingReply: boolean;
}

export interface AdminSupportMessage extends SupportMessage {
  staffName: string | null;
}

export interface AdminSupportDetail {
  ticket: AdminSupportTicket;
  messages: AdminSupportMessage[];
}

export interface AdminSupportQuery {
  q?: string;
  status?: string;
  scope: SupportScope;
  page: number;
  size: number;
}

export interface SupportAssignee {
  id: string;
  fullName: string;
}

/** A staff action on one ticket, with the request body its endpoint expects. */
export type AdminSupportAction =
  | { action: 'reply'; body: { message: string; status: StaffSupportStatus } }
  | { action: 'status'; body: { status: StaffSupportStatus } }
  | { action: 'assign'; body: { staffId: string } };
