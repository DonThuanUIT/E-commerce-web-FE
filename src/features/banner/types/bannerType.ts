import { msg } from '../../../shared/i18n/language.ts';
export type BannerDisplayStatus =
  'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';

export type BannerPlacement = 'HERO' | 'FEED_BANNER';

export type BannerStatusFilter = 'ALL' | BannerDisplayStatus;

export interface PublicBanner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  videoUrl?: string | null;
  mobileVideoUrl?: string | null;
  linkUrl: string;
  ctaLabel: string | null;
  displayOrder: number;
  startsAt: string;
  endsAt: string;
  placement?: BannerPlacement;
}

export interface AdminBanner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  videoUrl?: string | null;
  mobileVideoUrl?: string | null;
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
  placement?: BannerPlacement;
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
  mediaMode?: 'IMAGE' | 'VIDEO';
  placement?: BannerPlacement;
  title: string;
  subtitle?: string | null;
  imageUrl: string;
  mobileImageUrl?: string | null;
  videoUrl?: string | null;
  mobileVideoUrl?: string | null;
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
  { value: 'ALL', label: msg('All') },
  { value: 'ACTIVE', label: msg('Visible') },
  { value: 'SCHEDULED', label: msg('Scheduled') },
  { value: 'EXPIRED', label: msg('Expired') },
  { value: 'DISABLED', label: msg('Disabled') },
];
