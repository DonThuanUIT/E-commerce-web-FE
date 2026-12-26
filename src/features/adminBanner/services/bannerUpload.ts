import axios from 'axios';
import { msg } from '../../../shared/i18n/language.ts';
import type { ApiResponse } from '../../../shared/types/apiType';
import { staffAxios } from '../../staffAuth/services/staffAxios';
import type { ImageUploadTicket } from '../../product/types/productImageUpload';

export type Slot = 'IMAGE' | 'VIDEO' | 'MOBILE_VIDEO';
export const limits = { IMAGE: 10, VIDEO: 8, MOBILE_VIDEO: 4 };

export function checkFile(file: Pick<File, 'size' | 'type'>, slot: Slot) {
  if (!file.size || file.size > limits[slot] * 1024 * 1024)
    return msg('Choose a non-empty file up to {0} MB.', limits[slot]);
  if (
    slot === 'IMAGE'
      ? !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
      : file.type !== 'video/mp4'
  )
    return msg('Unsupported file type.');
}

export async function uploadBanner(
  file: File,
  slot: Slot,
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const response = await staffAxios.post<ApiResponse<ImageUploadTicket>>(
    '/v1/admin/banners/uploads/signature',
    undefined,
    { params: { slot }, signal },
  );
  const ticket = response.data.data;
  if (
    !ticket ||
    new URL(ticket.uploadUrl).origin !== 'https://api.cloudinary.com'
  )
    throw Error();
  const body = new FormData();
  for (const [key, value] of Object.entries(ticket.fields))
    body.append(key, value);
  body.append('file', file);
  const { data } = await axios.post<{
    secure_url: string;
    video?: { codec: string };
    duration?: number;
  }>(ticket.uploadUrl, body, {
    signal,
    timeout: 120000,
    onUploadProgress: (e) =>
      progress(Math.min(99, Math.round((e.progress ?? 0) * 100))),
  });
  if (new URL(data.secure_url).origin !== 'https://res.cloudinary.com')
    throw Error();
  if (
    slot !== 'IMAGE' &&
    (data.video?.codec !== 'h264' || !data.duration || data.duration > 15)
  )
    throw new RangeError();
  return data.secure_url;
}
