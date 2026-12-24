import { msg } from '../../../shared/i18n/language.ts';
import { Tape, type TapeLabel } from '../../../shared/components/tape';
import { useSavedMeasurements } from '../../measurements';
import { usePublicSizeChart } from '../../sizeChart';
import { buildChestScale, type ChestScale } from '../utils/chestScale';

/** Share of the tape a printed size and number need to stay readable. */
const LABEL_SHARE = 0.16;

/** Product data shown on the chest tape. */
interface ChestTapeProps {
  /** Size chart assigned to the product, or null when it has none. */
  sizeChartId: string | null;
  /** Size options in the order of the size buttons below the tape. */
  sizes: string[];
  selectedSize: string;
}

/**
 * Prints the start of every range; names the sizes when the buttons do not line
 * up. Leaves out text that the customer's mark would cross.
 */
function printLabels(
  scale: ChestScale,
  selectedSize: string,
  chest: number | undefined,
): TapeLabel[] {
  const { min, max, ranges, even } = scale;
  const room = (max - min) * LABEL_SHARE;
  const labels: TapeLabel[] = [];
  for (const range of [...ranges].sort((a, b) => a.min - b.min)) {
    const previous = labels.at(-1);
    if (!even && previous && range.min - previous.at < room) continue;
    labels.push({
      at: range.min,
      text: even ? String(range.min) : `${range.size} ${range.min}`,
      strong: range.size === selectedSize,
    });
  }
  const last = labels[labels.length - 1];
  if (even || max - last.at >= room * 1.6) {
    labels.push({ at: max, text: String(max), side: 'left' });
  }

  const textWidth = even ? room / 2 : room;
  return labels.filter(({ at, side }) => {
    if (chest === undefined) return true;
    const distance = side === 'left' ? at - chest : chest - at;
    return distance <= 0 || distance >= textWidth;
  });
}

/**
 * Chest range of every size on a measuring tape, with the selected size
 * underlined and the signed-in customer's own chest marked.
 *
 * @param {ChestTapeProps} props - Size chart and size selection of the product.
 * @returns {React.JSX.Element | null} Tape, or nothing while the chart loads,
 * when it fails to load, or when it lacks the chest range of a sold size.
 */
export function ChestTape({
  sizeChartId,
  sizes,
  selectedSize,
}: ChestTapeProps) {
  const { data: chart } = usePublicSizeChart(sizeChartId);
  const { data: saved } = useSavedMeasurements();
  const scale = chart ? buildChestScale(chart.rows, sizes) : null;
  if (!scale) return null;

  const { min, max, ranges } = scale;
  const share = (value: number) =>
    Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));
  const selected = ranges.find(({ size }) => size === selectedSize);

  const chest = saved?.chest;
  const chestText =
    chest === undefined
      ? null
      : chest < min || chest > max
        ? msg('Your chest {0} cm, outside this chart', chest)
        : msg('Your chest {0} cm', chest);
  const chestAt = chest === undefined ? 0 : share(chest);
  // The name of the scale moves to whichever side the customer's text leaves free.
  const nameOnRight =
    chestText !== null && (chestAt <= 35 || (chestAt > 60 && chestAt <= 75));

  const label = [
    msg(
      'Chest range by size: {0}.',
      ranges
        .map((range) => `${range.size} ${range.min}–${range.max} cm`)
        .join(', '),
    ),
    selected && msg('Selected size: {0}.', selected.size),
    chestText && `${chestText}.`,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="relative pt-6.5 text-sm leading-5">
      <div aria-hidden="true">
        <span
          className={`absolute top-0 text-ink-soft ${nameOnRight ? 'right-0' : 'left-0'}`}
        >
          {msg('Chest (cm)')}
        </span>
        {chestText && (
          <span
            className="absolute top-0 font-semibold whitespace-nowrap text-wine"
            style={
              chestAt > 60
                ? { right: `${100 - chestAt}%` }
                : { left: `${chestAt}%` }
            }
          >
            {chestText}
          </span>
        )}
      </div>
      <div className="relative">
        <Tape
          label={label}
          min={min}
          max={max}
          ticks={max - min}
          majorTicks={scale.even ? ranges.length : undefined}
          labels={printLabels(scale, selectedSize, chest)}
          marks={chest === undefined ? [] : [chest]}
        />
        {selected && (
          <span
            aria-hidden="true"
            className="absolute bottom-0 h-1 bg-wine transition-[left,width] duration-300"
            style={{
              left: `${share(selected.min)}%`,
              width: `${share(selected.max) - share(selected.min)}%`,
            }}
          />
        )}
      </div>
    </div>
  );
}
