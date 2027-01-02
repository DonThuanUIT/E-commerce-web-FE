import { normalizeSearchText } from '../../../shared/utils/formatters.ts';

export const SEARCH_HISTORY_STORAGE_KEY = 'atelier.search-history';
export const MAX_RECENT_SEARCHES = 6;

export function parseSearchHistory(serialized: string | null): string[] {
  if (!serialized) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(serialized);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  return parsed.reduce<string[]>((items, value) => {
    if (typeof value !== 'string') return items;
    const term = value.trim();
    const normalized = normalizeSearchText(term);
    if (
      !normalized ||
      items.some((item) => normalizeSearchText(item) === normalized)
    )
      return items;
    return [...items, term].slice(0, MAX_RECENT_SEARCHES);
  }, []);
}

export function addSearchHistory(history: string[], value: string): string[] {
  const term = value.trim();
  const normalized = normalizeSearchText(term);
  if (!normalized) return history.slice(0, MAX_RECENT_SEARCHES);

  return [
    term,
    ...history.filter((item) => normalizeSearchText(item) !== normalized),
  ].slice(0, MAX_RECENT_SEARCHES);
}

export function removeSearchHistory(
  history: string[],
  value: string,
): string[] {
  const normalized = normalizeSearchText(value);
  return history.filter((item) => normalizeSearchText(item) !== normalized);
}
