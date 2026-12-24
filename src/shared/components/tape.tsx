import type { ReactNode } from 'react';

/** Text placed at a value of the tape. */
export interface TapeLabel {
  /** Position on the scale, between min and max. */
  at: number;
  /** Text printed at that position. */
  text: ReactNode;
  /** Side of the position the text sits on; defaults to the right. */
  side?: 'left' | 'right';
  /** Prints the text in wine, for the value being pointed at. */
  strong?: boolean;
}

/** Scale and content of a measuring tape. */
interface TapeProps {
  /** Sentence read by screen readers instead of the drawing. */
  label: string;
  /** Value at the left end. */
  min?: number;
  /** Value at the right end; must be larger than min. */
  max: number;
  /** Number of equal gaps between the short ticks. */
  ticks: number;
  /** Number of equal gaps between the long ticks. */
  majorTicks?: number;
  /** Numbers and words printed on the tape. */
  labels?: TapeLabel[];
  /** Values crossed by a wine line. */
  marks?: number[];
  /** Value up to which the lower edge is filled. */
  fill?: number;
  /** Extra classes, such as margins. */
  className?: string;
}

const tickRow = (gaps: number) =>
  `repeating-linear-gradient(90deg, var(--color-ink) 0 1px, transparent 1px calc((100% - 1px) / ${gaps}))`;

/**
 * Draws the yellow measuring tape used for real, measurable data only.
 *
 * Values outside the scale stick to its ends.
 *
 * @param {TapeProps} props - Scale, printed labels, marks and filled part.
 * @returns {React.JSX.Element} Tape exposed to assistive technology as one image.
 */
export function Tape({
  label,
  min = 0,
  max,
  ticks,
  majorTicks,
  labels = [],
  marks = [],
  fill,
  className = '',
}: TapeProps) {
  const percent = (value: number) => {
    const share = ((value - min) / (max - min)) * 100;
    return Math.min(100, Math.max(0, share));
  };
  const rows = majorTicks ? [ticks, majorTicks] : [ticks];

  return (
    <div
      role="img"
      aria-label={label}
      className={`relative h-9 overflow-hidden bg-tape bg-no-repeat text-ink ${className}`}
      style={{
        backgroundImage: rows.map(tickRow).join(', '),
        backgroundSize: rows
          .map((_, index) => `100% ${index === 0 ? 8 : 16}px`)
          .join(', '),
      }}
    >
      {labels.map((item, index) => {
        const position = percent(item.at);
        return (
          <span
            key={index}
            className={`type-num absolute bottom-[5px] px-1.5 text-[13px] leading-4 font-semibold whitespace-nowrap ${item.strong ? 'text-wine' : ''}`}
            style={
              item.side === 'left'
                ? { right: `${100 - position}%` }
                : { left: `${position}%` }
            }
          >
            {item.text}
          </span>
        );
      })}
      {fill !== undefined && (
        <span
          className="absolute bottom-0 left-0 h-1 bg-wine transition-[width] duration-300"
          style={{ width: `${percent(fill)}%` }}
        />
      )}
      {marks.map((value, index) => (
        <span
          key={index}
          className="absolute inset-y-0 w-[3px] bg-wine transition-[left] duration-300"
          style={{ left: `min(${percent(value)}%, calc(100% - 3px))` }}
        />
      ))}
    </div>
  );
}
