import { X } from 'lucide-react';
import { msg } from '../../../shared/i18n/language.ts';

/** One applied filter; pressing it removes the filter. */
export function FilterChip({
  label,
  colorHex,
  onRemove,
}: {
  label: string;
  colorHex?: string | null;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={msg('Remove filter: {0}', label)}
      onClick={onRemove}
      className="inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 rounded-full border border-field pr-3 pl-4 text-left text-sm leading-5 hover:border-ink hover:bg-ground"
    >
      {colorHex && (
        <span
          className="size-4 flex-none rounded-full border border-black/20"
          style={{ backgroundColor: colorHex }}
        />
      )}
      <span className="min-w-0 wrap-anywhere">{label}</span>
      <X className="size-4 flex-none" strokeWidth={1.6} aria-hidden />
    </button>
  );
}
