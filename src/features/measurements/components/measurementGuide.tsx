import { msg } from '../../../shared/i18n/language.ts';
import { Scale } from 'lucide-react';
import type { Measurements } from '../services/measurementService';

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
const bands = [
  ['chest', 88, 31, msg('Chest')],
  ['waist', 122, 22, msg('Waistline')],
  ['hip', 155, 33, msg('Hips')],
] as const;

/**
 * Body drawing with the active measurement highlighted, and how to take it.
 *
 * @param {{ active: keyof Measurements; expanded: boolean }} props - Highlighted
 * measurement, and whether the drawing is open on phones.
 * @returns {React.JSX.Element} Drawing and one sentence of advice.
 */
export function MeasurementGuide({
  active,
  expanded,
}: {
  active: keyof Measurements;
  expanded: boolean;
}) {
  return (
    <div className="flex flex-col items-center justify-center bg-mist-light px-5 py-4 md:py-8">
      <svg
        id="measure-guide"
        viewBox="0 0 244 330"
        className={`h-44 w-full md:block md:h-80 ${expanded ? 'block' : 'hidden'}`}
        aria-hidden="true"
      >
        <g
          stroke="var(--color-field)"
          strokeWidth="1.3"
          fill="#fff"
          strokeLinejoin="round"
        >
          <path d="M112 10 C95 10 93 24 97 38 L104 50 L104 55 Q103 59 83 64 Q72 66 70 84 L65 119 L53 163 Q49 175 55 183 L61 172 L64 161 L78 123 L84 98 Q94 119 85 137 Q76 154 80 182 L91 232 Q89 254 99 299 L91 312 Q90 316 105 315 L108 308 L108 238 L112 177 L116 238 L116 308 L119 315 Q134 316 133 312 L125 299 Q135 254 133 232 L144 182 Q148 154 139 137 Q130 119 140 98 L146 123 L160 161 L163 172 L169 183 Q175 175 171 163 L159 119 L154 84 Q152 66 141 64 Q121 59 120 55 L120 50 L127 38 C131 24 129 10 112 10Z" />
          <path
            d="M92 66 Q112 76 132 66 M112 76V153 M85 143 Q112 151 139 143"
            fill="none"
            strokeDasharray="3 4"
          />
        </g>
        <g
          stroke={
            active === 'heightCm'
              ? 'var(--color-wine)'
              : 'var(--color-line-muted)'
          }
          strokeWidth={active === 'heightCm' ? 2 : 1}
        >
          <path d="M24 10V315M17 10H31M17 315H31" />
          <path d="M31 10H103M31 315H93" strokeDasharray="3 5" />
        </g>
        {bands.map(([key, y, r, label]) => {
          const selected = key === active;
          return (
            <g
              key={key}
              fill={selected ? 'var(--color-wine)' : 'var(--color-ink-soft)'}
            >
              <ellipse
                cx="112"
                cy={y}
                rx={r}
                ry="5"
                fill={selected ? 'var(--color-tape)' : 'none'}
                stroke="currentColor"
                className={selected ? 'text-wine' : 'text-field'}
                strokeWidth={selected ? 2 : 1}
              />
              <path
                d={'M' + (112 + r) + ' ' + y + 'H187'}
                stroke={
                  selected ? 'var(--color-wine)' : 'var(--color-line-muted)'
                }
              />
              <circle cx="187" cy={y} r={selected ? 4 : 2} />
              <text
                x="196"
                y={y + 5}
                fontSize="14"
                fontWeight={selected ? 700 : 400}
              >
                {label}
              </text>
            </g>
          );
        })}
        {active === 'weightKg' && (
          <>
            <rect
              x="74"
              y="316"
              width="76"
              height="9"
              rx="4"
              fill="var(--color-wine)"
            />
            <Scale x={164} y={295} size={26} />
          </>
        )}
      </svg>
      <p
        className="max-w-sm text-center text-[15px] leading-5.5 text-ink-mid md:mt-5"
        id="measure-tip"
        aria-live="polite"
      >
        {tips[active]}
      </p>
    </div>
  );
}
