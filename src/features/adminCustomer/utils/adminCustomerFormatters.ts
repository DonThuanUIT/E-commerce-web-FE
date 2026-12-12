export {
  formatAdminVND as formatCustomerVND,
  formatAdminDateTime as formatCustomerDateTime,
  formatAdminDateShort as formatCustomerDate,
} from '../../adminOrder/utils/adminOrderFormatters.ts';

export interface CustomerBadgeMeta {
  label: string;
  tone: 'success' | 'neutral' | 'warning' | 'danger' | 'info';
}

export function getCustomerStatusMeta(
  status: string | null | undefined,
): CustomerBadgeMeta {
  const normalized = (status || '').trim().toUpperCase();
  if (normalized === '1' || normalized === 'ACTIVE') {
    return { label: 'Hoạt động', tone: 'success' };
  }
  if (
    normalized === '0' ||
    normalized === 'LOCKED' ||
    normalized === 'BANNED'
  ) {
    return { label: 'Tạm khóa', tone: 'danger' };
  }
  return { label: status || 'Ngừng hoạt động', tone: 'neutral' };
}

export function getReturnStatusMeta(
  status: string | null | undefined,
): CustomerBadgeMeta {
  const normalized = (status || '').trim().toUpperCase();
  switch (normalized) {
    case 'REQUESTED':
      return { label: 'Chờ duyệt', tone: 'warning' };
    case 'APPROVED':
      return { label: 'Đã duyệt', tone: 'info' };
    case 'RECEIVED':
      return { label: 'Đã nhận hàng', tone: 'info' };
    case 'COMPLETED':
      return { label: 'Hoàn tất', tone: 'success' };
    case 'REJECTED':
      return { label: 'Từ chối', tone: 'danger' };
    case 'CANCELLED':
      return { label: 'Đã hủy', tone: 'neutral' };
    default:
      return { label: status || 'Không rõ', tone: 'neutral' };
  }
}

export function getReturnTypeLabel(type: string | null | undefined): string {
  const normalized = (type || '').trim().toUpperCase();
  if (normalized === 'EXCHANGE') return 'Đổi hàng';
  if (normalized === 'REFUND') return 'Hoàn tiền';
  return type || '—';
}

export function getReturnReasonLabel(
  reasonCategory: string | null | undefined,
): string {
  const normalized = (reasonCategory || '').trim().toUpperCase();
  switch (normalized) {
    case 'DEFECTIVE':
      return 'Sản phẩm lỗi';
    case 'WRONG_SIZE':
      return 'Nhầm kích cỡ';
    case 'NOT_AS_DESCRIBED':
      return 'Không đúng mô tả';
    case 'OTHER':
      return 'Lý do khác';
    default:
      return reasonCategory || '—';
  }
}

export function getCustomerGenderLabel(
  gender: string | null | undefined,
): string {
  const normalized = (gender || '').trim().toUpperCase();
  if (normalized === 'MALE' || normalized === 'M') return 'Nam';
  if (normalized === 'FEMALE' || normalized === 'F') return 'Nữ';
  if (normalized === 'OTHER') return 'Khác';
  return gender || 'Chưa cập nhật';
}

export function getCustomerInitials(name: string | null | undefined): string {
  if (!name || !name.trim()) return 'KH';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
