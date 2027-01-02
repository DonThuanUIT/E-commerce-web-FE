import { msg, uiLocale } from '../../../shared/i18n/language.ts';
import type {
  AdminBannerQueryParams,
  BannerDisplayStatus,
  BannerPlacement,
} from '../types/bannerType.ts';

function isSafeUrl(raw: string, required: boolean): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return !required;
  }
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x20 || code === 0x7f) {
      return false;
    }
  }
  if (trimmed.startsWith('//')) {
    return false;
  }
  if (trimmed.startsWith('/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      Boolean(parsed.host)
    );
  } catch {
    return false;
  }
}

export function isSafeBannerImageUrl(raw: string, required = true): boolean {
  return isSafeUrl(raw, required);
}

export function isSafeBannerLinkUrl(raw: string): boolean {
  return isSafeUrl(raw, true);
}

export function isExternalBannerUrl(url: string): boolean {
  const trimmed = url.trim().toLowerCase();
  return trimmed.startsWith('http://') || trimmed.startsWith('https://');
}

export function toDateTimeLocalValue(iso?: string | null): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

export function fromDateTimeLocalValue(localValue: string): string {
  if (!localValue) return '';
  const dt = new Date(localValue);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toISOString();
}

export interface BannerFormValues {
  videoMode?: boolean;
  placement?: BannerPlacement;
  videoUrl?: string;
  mobileVideoUrl?: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  mobileImageUrl: string;
  linkUrl: string;
  ctaLabel: string;
  displayOrder: string;
  startsAtLocal: string;
  endsAtLocal: string;
  active: boolean;
}

export type BannerFormErrors = Partial<
  Record<
    | 'title'
    | 'subtitle'
    | 'videoUrl'
    | 'imageUrl'
    | 'mobileImageUrl'
    | 'linkUrl'
    | 'ctaLabel'
    | 'displayOrder'
    | 'schedule',
    string
  >
>;

export function validateBannerForm(values: BannerFormValues): BannerFormErrors {
  const errors: BannerFormErrors = {};

  const title = values.title.trim();
  if (!title) {
    errors.title = msg('Enter a banner title.');
  } else if (title.length > 150) {
    errors.title = msg('Title cannot exceed 150 characters.');
  }

  if (values.subtitle.trim().length > 300) {
    errors.subtitle = msg('Subtitle cannot exceed 300 characters.');
  }

  if (values.ctaLabel.trim().length > 60) {
    errors.ctaLabel = msg('Button label cannot exceed 60 characters.');
  }

  if (values.videoMode && !values.videoUrl)
    errors.videoUrl = msg('Upload a desktop video first.');
  if (!isSafeBannerImageUrl(values.imageUrl, true)) {
    errors.imageUrl = msg('Use a valid relative or HTTP image URL.');
  }

  if (
    values.mobileImageUrl.trim() &&
    !isSafeBannerImageUrl(values.mobileImageUrl, false)
  ) {
    errors.mobileImageUrl = msg('Use a valid mobile image URL.');
  }

  if (!isSafeBannerLinkUrl(values.linkUrl)) {
    errors.linkUrl = msg('Use a valid destination URL.');
  }

  const order = Number(values.displayOrder);
  if (!Number.isInteger(order) || order < 0) {
    errors.displayOrder = msg('Enter a nonnegative integer.');
  }

  const startMs = Date.parse(values.startsAtLocal);
  const endMs = Date.parse(values.endsAtLocal);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) {
    errors.schedule = msg('Set start and end times.');
  } else if (endMs <= startMs) {
    errors.schedule = msg('End time must follow start time.');
  }

  return errors;
}

export function buildAdminBannerQueryParams(
  params: AdminBannerQueryParams = {},
): Record<string, string | number> {
  const query: Record<string, string | number> = {};
  if (params.status && params.status !== 'ALL') {
    query.status = params.status;
  }
  const keyword = params.keyword?.trim();
  if (keyword) {
    query.keyword = keyword;
  }
  if (typeof params.page === 'number' && params.page >= 0) {
    query.page = params.page;
  }
  if (typeof params.size === 'number' && params.size > 0) {
    query.size = params.size;
  }
  return query;
}

export function formatBannerDateTime(iso?: string | null): string {
  if (!iso) return '--';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString(uiLocale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function getBannerDisplayStatusMeta(status: BannerDisplayStatus): {
  label: string;
  badgeClass: string;
} {
  switch (status) {
    case 'ACTIVE':
      return {
        label: msg('Visible'),
        badgeClass: 'border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]',
      };
    case 'SCHEDULED':
      return {
        label: msg('Scheduled'),
        badgeClass: 'border-[#bfdbfe] bg-[#eff6ff] text-[#1d4ed8]',
      };
    case 'EXPIRED':
      return {
        label: msg('Expired'),
        badgeClass: 'border-[#fde68a] bg-[#fffbeb] text-[#b45309]',
      };
    case 'DISABLED':
      return {
        label: msg('Disabled'),
        badgeClass: 'border-[#fecdd3] bg-[#fff1f2] text-[#be123c]',
      };
  }
}
