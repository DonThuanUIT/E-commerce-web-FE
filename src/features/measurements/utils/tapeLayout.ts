/** One body measurement placed on the header tape. */
export interface TapePoint {
  /** Name shown next to the number. */
  name: string;
  /** Length in whole centimeters. */
  value: number;
}

/** Text next to a mark; `flip` puts it on the left side of the mark. */
export interface TapeText {
  at: number;
  text: string;
  flip: boolean;
}

/** Pixel positions of everything drawn on one tape. */
export interface TapeLayout {
  /** Width of one centimeter in pixels. */
  scale: number;
  /** Pixel position of each mark. */
  marks: number[];
  /** Names and values next to the marks, without overlaps. */
  texts: TapeText[];
  /** Printed tens that do not collide with the names. */
  tens: TapeText[];
  /** Pixel offsets of the short and the long ticks. */
  tickOffset: [number, number];
}

/** Room, in pixels, that a name and its number need. */
const TEXT_WIDTH = 74;

/**
 * Chooses which side of its mark each name sits on, and joins two names when
 * three marks are too close to be told apart.
 */
function placeTexts(points: TapePoint[], scale: number): TapeText[] {
  const [first, second, third] = points;
  const gap = (a: TapePoint, b: TapePoint) => (b.value - a.value) * scale;
  const text = (point: TapePoint, flip: boolean) => ({
    at: point.value,
    text: `${point.name} ${point.value}`,
    flip,
  });

  if (gap(second, third) >= TEXT_WIDTH) {
    return [
      text(first, gap(first, second) < TEXT_WIDTH),
      text(second, false),
      text(third, false),
    ];
  }
  if (gap(first, second) >= TEXT_WIDTH) {
    return [
      text(first, gap(first, second) < TEXT_WIDTH * 2),
      text(second, true),
      text(third, false),
    ];
  }
  return [
    text(first, true),
    {
      at: third.value,
      text: `${second.name} ${second.value}, ${third.name} ${third.value}`,
      flip: false,
    },
  ];
}

const sorted = (points: TapePoint[]) =>
  [...points].sort((a, b) => a.value - b.value);

/** First multiple of five at or after the value. */
const nextFive = (value: number) => Math.ceil(value / 5) * 5;

/**
 * Lays out the desktop tape: 10px per centimeter, positions relative to the
 * middle of the tape.
 *
 * @param {TapePoint[]} points - Exactly three measurements, in any order.
 * @returns {TapeLayout} Positions relative to the center of the tape.
 */
export function layoutWideTape(points: TapePoint[]): TapeLayout {
  const ordered = sorted(points);
  const low = ordered[0].value;
  const high = ordered[2].value;
  const scale = 10;
  const center = low < 48 || high > 102 ? Math.round((low + high) / 2) : 72;
  const at = (value: number) => (value - center) * scale;
  const texts = placeTexts(ordered, scale);

  const tens: TapeText[] = [];
  for (let ten = 10; ten <= 190; ten += 10) {
    const position = at(ten);
    if (position < -380 || position > 390) continue;
    const start = position - 4;
    const end = position + 30;
    const hitsMark = ordered.some(
      ({ value }) => at(value) >= start && at(value) <= end,
    );
    const hitsText = texts.some((item) => {
      const width = item.text.length > 12 ? TEXT_WIDTH * 2 : TEXT_WIDTH;
      const left = item.flip ? at(item.at) - width : at(item.at);
      return end > left && start < left + width;
    });
    if (!hitsMark && !hitsText)
      tens.push({ at: position, text: String(ten), flip: false });
  }

  return {
    scale,
    marks: ordered.map(({ value }) => at(value)),
    texts: texts.map((item) => ({ ...item, at: at(item.at) })),
    tens,
    tickOffset: [scale / 2, scale * 2.5 + at(nextFive(center))],
  };
}

/**
 * Lays out the phone tape: it starts just before the smallest value and shrinks
 * the scale until everything fits a 360px screen beside the edit link.
 *
 * @param {TapePoint[]} points - Exactly three measurements, in any order.
 * @returns {TapeLayout} Positions relative to the left edge of the tape.
 */
export function layoutSlimTape(points: TapePoint[]): TapeLayout {
  const ordered = sorted(points);
  const low = ordered[0].value;
  const high = ordered[2].value;
  let scale = 10;
  let start = 8;
  for (; scale > 1; scale--) {
    const texts = placeTexts(ordered, scale);
    start = texts[0].flip ? TEXT_WIDTH : 8;
    const lastWidth = texts.length < 3 ? TEXT_WIDTH * 1.7 : TEXT_WIDTH;
    if (start + (high - low) * scale + lastWidth <= 306) break;
  }
  const at = (value: number) => start + (value - low) * scale;

  return {
    scale,
    marks: ordered.map(({ value }) => at(value)),
    texts: placeTexts(ordered, scale).map((item) => ({
      ...item,
      at: at(item.at),
    })),
    tens: [],
    tickOffset: [start % scale, at(nextFive(low)) - scale * 5],
  };
}
