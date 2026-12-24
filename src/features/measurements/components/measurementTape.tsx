import { msg } from '../../../shared/i18n/language.ts';
import { Link } from 'react-router-dom';
import { customerTokenStorage } from '../../auth/utils/customerTokenStorage';
import { useSavedMeasurements } from '../hooks/useSavedMeasurements';
import {
  layoutSlimTape,
  layoutWideTape,
  type TapeLayout,
} from '../utils/tapeLayout';

const MEASUREMENTS_PATH = '/account/measurements';
const LINK_CLASS =
  'inline-flex h-11 items-end pb-1.5 font-semibold underline underline-offset-3 hover:text-wine focus-visible:-outline-offset-2';

/** Ticks along the top edge; the offsets line them up with the numbers. */
function Ticks({
  scale,
  offset,
  centered,
  className,
}: {
  scale: number;
  offset: [number, number];
  centered: boolean;
  className: string;
}) {
  const x = (value: number) =>
    centered ? `calc(50% + ${value}px)` : `${value}px`;
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-0 bg-[linear-gradient(90deg,var(--color-ink)_1px,transparent_1px),linear-gradient(90deg,var(--color-ink)_1px,transparent_1px)] bg-repeat-x ${className}`}
      style={{
        backgroundSize: `${scale}px 6px, ${scale * 5}px 12px`,
        backgroundPosition: `${x(offset[0])} 0, ${x(offset[1])} 0`,
      }}
    />
  );
}

/** Marks, names and tens of one tape, positioned from its own origin. */
function Drawing({
  layout,
  label,
  className,
}: {
  layout: TapeLayout;
  label: string;
  className: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`absolute top-0 h-11 w-0 ${className}`}
    >
      {layout.tens.map((ten) => (
        <span
          key={ten.at}
          className="type-num absolute top-5 px-1.5 font-medium whitespace-nowrap"
          style={{ left: ten.at }}
        >
          {ten.text}
        </span>
      ))}
      {layout.marks.map((mark, index) => (
        <i
          key={index}
          className="absolute top-0 -ml-px h-[38px] w-[3px] bg-wine"
          style={{ left: mark }}
        />
      ))}
      {layout.texts.map((item) => (
        <span
          key={item.text}
          className={`absolute top-5 px-1.5 font-semibold whitespace-nowrap text-wine ${item.flip ? '-translate-x-full' : ''}`}
          style={{ left: item.at }}
        >
          {item.text}
        </span>
      ))}
    </div>
  );
}

/**
 * Yellow tape above the storefront header with the customer's chest, waist and
 * hips. Without saved numbers it invites the visitor to save them; while they
 * load, or when loading fails, it stays usable as a link to the form.
 *
 * @returns {React.JSX.Element} Tape spanning the full page width.
 */
export function MeasurementTape() {
  const signedIn = Boolean(customerTokenStorage.getAccessToken());
  const { data, isPending, isError } = useSavedMeasurements();

  if (!data) {
    const unknown = signedIn && (isPending || isError);
    return (
      <div className="relative h-11 overflow-hidden bg-tape text-[13px] leading-[18px] text-ink">
        <Ticks scale={10} offset={[5, 25]} centered className="" />
        <p className="relative flex h-11 items-end justify-center gap-3 px-5">
          {!unknown && (
            <span className="pb-1.5">
              {msg('Know your measurements, pick a size with ease.')}
            </span>
          )}
          <Link to={MEASUREMENTS_PATH} className={LINK_CLASS}>
            {unknown ? msg('Body measurements') : msg('Save measurements')}
          </Link>
        </p>
      </div>
    );
  }

  const points = [
    { name: msg('Chest'), value: data.chest },
    { name: msg('Waistline'), value: data.waist },
    { name: msg('Hips'), value: data.hip },
  ];
  const label = msg(
    'Saved measurements: chest {0} cm, waist {1} cm, hips {2} cm',
    data.chest,
    data.waist,
    data.hip,
  );
  const wide = layoutWideTape(points);
  const slim = layoutSlimTape(points);

  return (
    <div className="relative h-11 overflow-hidden bg-tape text-[13px] leading-[18px] text-ink">
      <Ticks
        scale={wide.scale}
        offset={wide.tickOffset}
        centered
        className="hidden lg:block"
      />
      <Ticks
        scale={slim.scale}
        offset={slim.tickOffset}
        centered={false}
        className="lg:hidden"
      />
      <span className="absolute top-5 left-10 hidden xl:block">
        {msg('Saved measurements (cm)')}
      </span>
      <Drawing
        layout={wide}
        label={label}
        className="left-1/2 hidden lg:block"
      />
      <Drawing layout={slim} label={label} className="left-0 lg:hidden" />
      <Link
        to={MEASUREMENTS_PATH}
        aria-label={msg('Edit measurements')}
        className={`absolute top-0 right-0 bg-tape px-3 lg:right-6 lg:px-4 ${LINK_CLASS}`}
      >
        <span className="sm:hidden">{msg('Edit')}</span>
        <span className="hidden sm:inline">{msg('Edit measurements')}</span>
      </Link>
    </div>
  );
}
