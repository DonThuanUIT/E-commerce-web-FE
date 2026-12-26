import { useEffect, useRef, useState } from 'react';
import { Upload, Check } from 'lucide-react';
import { msg } from '../../../shared/i18n/language.ts';
import {
  checkFile,
  limits,
  uploadBanner,
  type Slot,
} from '../services/bannerUpload';

function durationOf(file: File, signal: AbortSignal) {
  return new Promise<number>((resolve, reject) => {
    const video = document.createElement('video');
    const src = URL.createObjectURL(file);
    const cleanup = () => {
      URL.revokeObjectURL(src);
      clearTimeout(timer);
      signal.removeEventListener('abort', fail);
    };
    const fail = () => {
      cleanup();
      reject(new RangeError());
    };
    const timer = setTimeout(fail, 10000);
    signal.addEventListener('abort', fail, { once: true });
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      cleanup();
      resolve(video.duration);
    };
    video.onerror = fail;
    video.src = src;
  });
}

interface Props {
  slot: Slot;
  label: string;
  removable?: boolean;
  url: string;
  disabled: boolean;
  onChange: (url: string) => void;
  onBusy: (busy: boolean) => void;
}
export function BannerFile({
  slot,
  label,
  removable,
  url,
  disabled,
  onChange,
  onBusy,
}: Props) {
  const task = useRef<AbortController | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [details, setDetails] = useState({ url: '', text: '' });
  const [retry, setRetry] = useState<File | null>(null);
  useEffect(() => () => task.current?.abort(), []);
  async function upload(file: File) {
    if (disabled || task.current) return;
    const invalid = checkFile(file, slot);
    setRetry(null);
    setError(invalid ?? '');
    if (invalid) return;
    const controller = new AbortController();
    task.current = controller;
    onBusy(true);
    setProgress(0);
    try {
      let detail = file.name + ' · ' + (file.size / 1048576).toFixed(2) + ' MB';
      if (slot !== 'IMAGE') {
        const seconds = await durationOf(file, controller.signal);
        if (!(seconds > 0 && seconds <= 15)) throw new RangeError();
        detail += ' · ' + seconds.toFixed(1) + ' s';
      }
      const result = await uploadBanner(
        file,
        slot,
        controller.signal,
        setProgress,
      );
      if (!controller.signal.aborted) {
        setDetails({ url: result, text: detail });
        onChange(result);
      }
    } catch (e) {
      if (!controller.signal.aborted) {
        if (e instanceof RangeError)
          setError(msg('Try another MP4 video up to 15 seconds long.'));
        else {
          setRetry(file);
          setError(msg('Upload failed. Check your connection and try again.'));
        }
      }
    } finally {
      task.current = null;
      setProgress(null);
      onBusy(false);
    }
  }
  return (
    <div className="min-w-0 rounded-xl border border-neutral-200 p-3 text-xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
        <span className="text-sm font-medium">{label}</span>
        {url && (slot !== 'IMAGE' || removable) && (
          <button
            type="button"
            disabled={disabled}
            className="text-neutral-600 underline underline-offset-2"
            onClick={() => {
              onChange('');
              setError('');
              setRetry(null);
            }}
          >
            {slot === 'IMAGE' ? msg('Remove cover') : msg('Remove video')}
          </button>
        )}
      </div>
      <div className="space-y-2">
        <label className="flex min-h-10 w-full cursor-pointer justify-center items-center gap-2 rounded-md border border-neutral-300 bg-neutral-50 px-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100 focus-within:ring-2 has-disabled:opacity-50">
          <Upload size={14} />
          <span className="sr-only">{label} </span>
          {slot === 'IMAGE'
            ? url
              ? msg('Change photo')
              : msg('Choose photo')
            : url
              ? msg('Change video')
              : msg('Choose video')}
          <input
            type="file"
            disabled={disabled}
            className="sr-only"
            accept={
              slot === 'IMAGE' ? 'image/jpeg,image/png,image/webp' : 'video/mp4'
            }
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void upload(file);
            }}
          />
        </label>
        <span className="block text-neutral-600">
          {slot === 'IMAGE'
            ? msg('JPG, PNG, WebP')
            : msg('MP4 up to 15 seconds')}{' '}
          · {msg('{0} MB', limits[slot])}
        </span>
      </div>
      {progress !== null && (
        <div className="mt-2 flex items-center gap-2">
          <progress
            aria-label={label}
            className="h-1.5 min-w-0 flex-1 accent-black"
            value={progress}
            max="100"
          />
          {progress}%
          <button type="button" onClick={() => task.current?.abort()}>
            {msg('Cancel')}
          </button>
        </div>
      )}
      {url && (slot !== 'IMAGE' || details.url === url) && (
        <p
          role="status"
          className="mt-1 flex items-center gap-1 break-all text-emerald-800"
        >
          <Check size={14} />
          {details.url === url ? details.text : msg('Video ready')}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-1 text-rose-700">
          {error}{' '}
          {retry && (
            <button
              type="button"
              disabled={disabled}
              className="underline"
              onClick={() => {
                if (retry) void upload(retry);
              }}
            >
              {msg('Retry')}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
