import { useState } from 'react';

/** Category picture that turns into a hanger drawing when there is none or it fails. */
export function CategoryImage({
  src,
  className,
}: {
  src: string | null;
  className: string;
}) {
  // Holds the URL, not a flag, so a new `src` is tried again.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (!src || failedSrc === src)
    return (
      <svg
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className="size-14 text-ink-soft"
      >
        <path d="M19.5 14.5a4.5 4.5 0 1 1 6.3 4.1c-1.2.5-1.8 1.3-1.8 2.4v2M24 23 6.8 33.6c-1.7 1-.9 3.4 1 3.4h32.4c1.9 0 2.7-2.4 1-3.4z" />
      </svg>
    );

  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={className}
    />
  );
}
