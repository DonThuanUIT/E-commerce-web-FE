import { msg } from '../../../shared/i18n/language.ts';
import type { Measurements } from '../services/measurementService';
import { measurementFields } from '../utils/measurementFields';

const tips = {
  heightCm: msg(
    'Stand straight against a wall without shoes and measure to the top of your head.',
  ),
  weightKg: msg(
    'Place the scale on a flat floor. Remove shoes before weighing.',
  ),
  chest: msg(
    'Measure around the fullest part of your chest, keeping the tape level.',
  ),
  waist: msg('Measure your natural waist without tightening the tape.'),
  hip: msg(
    'Stand with feet together and measure the fullest part of your hips.',
  ),
};
/** Line drawn on the figure for each measurement, and where its name goes. */
const marks = {
  heightCm: ['M24 10V315M16 10h16M16 315h16', 29, 52],
  weightKg: ['M70 318h84v9H70z', 162, 322],
  chest: ['M82 90c0 8 60 8 60 0s-60-8-60 0M142 90h40', 186, 95],
  waist: ['M87 130c0 7 50 7 50 0s-50-7-50 0M137 130h45', 186, 135],
  hip: ['M79 165c0 9 66 9 66 0s-66-9-66 0M145 165h37', 186, 170],
} as const;

export function MeasurementGuide({
  active,
  expanded,
}: {
  active: keyof Measurements;
  expanded: boolean;
}) {
  const [mark, textX, textY] = marks[active];
  return (
    <div className="px-4 py-4 text-center @min-[820px]:px-0 @min-[820px]:pb-0">
      <svg
        id="measure-guide"
        viewBox="0 0 244 330"
        className={`mb-5 h-75 w-full @min-[820px]:block @min-[820px]:h-90 ${expanded ? 'block' : 'hidden'}`}
        aria-hidden="true"
      >
        <path
          d="M112 10C95 10 93 24 97 38L104 50V55Q103 59 83 64Q72 66 70 84L65 119L53 163Q49 175 55 183L61 172L64 161L78 123L84 98Q94 119 85 137Q76 154 80 182L91 232Q89 254 99 299L91 312Q90 316 105 315L108 308V238L112 177L116 238V308L119 315Q134 316 133 312L125 299Q135 254 133 232L144 182Q148 154 139 137Q130 119 140 98L146 123L160 161L163 172L169 183Q175 175 171 163L159 119L154 84Q152 66 141 64Q121 59 120 55V50L127 38C131 24 129 10 112 10Z"
          className="fill-white stroke-field"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d={mark} fill="none" className="stroke-ink" strokeWidth="2" />
        <text
          x={textX}
          y={textY}
          fontSize="14"
          fontWeight="600"
          className="fill-ink"
        >
          {measurementFields.find(([key]) => key === active)?.[1]}
        </text>
      </svg>
      <p
        className="mx-auto min-h-11 max-w-90"
        id="measure-tip"
        aria-live="polite"
      >
        {tips[active]}
      </p>
    </div>
  );
}
