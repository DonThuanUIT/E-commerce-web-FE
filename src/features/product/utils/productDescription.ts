/** Markdown actions exposed by the product description toolbar. */
export type ProductDescriptionFormat =
  'bold' | 'italic' | 'list' | 'quote' | 'code' | 'link';

/** Updated text and selection after applying one explicit formatting action. */
interface ProductDescriptionEdit {
  /** Complete description, retaining text outside the selected range. */
  value: string;
  /** Start of the content selected after insertion. */
  selectionStart: number;
  /** End of the content selected after insertion. */
  selectionEnd: number;
}

/**
 * Formats selected description text as Markdown without interpreting HTML.
 * @param {string} value - Exact current description.
 * @param {number} start - Selection start; clamped to the current text length.
 * @param {number} end - Selection end; clamped to follow the start.
 * @param {ProductDescriptionFormat} format - User-selected wrapping or line prefix.
 * @returns {ProductDescriptionEdit} Edited value and content selection; empty selections insert "text".
 */
export function formatProductDescription(
  value: string,
  start: number,
  end: number,
  format: ProductDescriptionFormat,
): ProductDescriptionEdit {
  const from = Math.max(0, Math.min(start, value.length));
  const to = Math.max(from, Math.min(end, value.length));
  const selected = value.slice(from, to) || 'text';
  const wrappers = {
    bold: ['**', '**'],
    italic: ['*', '*'],
    code: ['`', '`'],
    link: ['[', '](https://)'],
  } as const;
  const isLineFormat = format === 'list' || format === 'quote';
  const prefix = isLineFormat
    ? format === 'list'
      ? '- '
      : '> '
    : wrappers[format][0];
  const inserted = isLineFormat
    ? selected
        .split('\n')
        .map((line) => `${prefix}${line}`)
        .join('\n')
    : `${prefix}${selected}${wrappers[format][1]}`;
  return {
    value: value.slice(0, from) + inserted + value.slice(to),
    selectionStart: from + prefix.length,
    selectionEnd: isLineFormat
      ? from + inserted.length
      : from + prefix.length + selected.length,
  };
}
