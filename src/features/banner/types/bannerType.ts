export type BannerDisplayStatus =
  'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';

export type BannerStatusFilter = 'ALL' | BannerDisplayStatus;

export interface PublicBanner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string;
  ctaLabel: string | null;
  displayOrder: number;
  startsAt: string;
  endsAt: string;
}

export interface AdminBanner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string;
  ctaLabel: string | null;
  displayOrder: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
  displayStatus: BannerDisplayStatus;
  createdBy: string | null;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminBannerStats {
  total: number;
  active: number;
  scheduled: number;
  expired: number;
  disabled: number;
}

export interface AdminBannerPageResponse {
  items: AdminBanner[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
}

export interface BannerUpsertPayload {
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  linkUrl: string;
  ctaLabel?: string | null;
  displayOrder: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
}

export interface AdminBannerQueryParams {
  status?: BannerStatusFilter;
  keyword?: string;
  page?: number;
  size?: number;
}

export const BANNER_STATUS_OPTIONS: ReadonlyArray<{
  value: BannerStatusFilter;
  label: string;
}> = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'ACTIVE', label: 'Đang hiển thị' },
  { value: 'SCHEDULED', label: 'Đã lên lịch' },
  { value: 'EXPIRED', label: 'Hết hạn' },
  { value: 'DISABLED', label: 'Đã tắt' },
];
