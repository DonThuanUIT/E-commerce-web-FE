import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Trash2, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { formatVND } from '../../../shared/utils/formatters';
import { ProductImage } from '../../../shared/components/ProductImage';
import { Dialog } from '../../../shared/components/Dialog';
import { msg } from '../../../shared/i18n/language.ts';
import { catalogService } from '../services/catalogService';
import {
  addSearchHistory,
  MAX_RECENT_SEARCHES,
  parseSearchHistory,
  removeSearchHistory,
  SEARCH_HISTORY_STORAGE_KEY,
} from '../utils/searchHistory';

const POPULAR_SEARCHES = [
  'Áo dài Tết',
  'Áo dài cách tân',
  'Áo dài nam',
  'Áo polo',
  'Blazer',
  'Hàng mới về',
];

function loadSearchHistory(): {
  searches: string[];
  storageUnavailable: boolean;
} {
  try {
    return {
      searches: parseSearchHistory(
        window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY),
      ),
      storageUnavailable: false,
    };
  } catch {
    return { searches: [], storageUnavailable: true };
  }
}

export function SearchOverlay({
  onClose,
  onOpenCategories,
}: {
  onClose: () => void;
  onOpenCategories: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [initialHistory] = useState(loadSearchHistory);
  const [recentSearches, setRecentSearches] = useState(initialHistory.searches);
  const [storageUnavailable, setStorageUnavailable] = useState(
    initialHistory.storageUnavailable,
  );
  const trimmedQuery = query.trim();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(trimmedQuery);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [trimmedQuery]);

  const showSuggestions =
    Boolean(trimmedQuery) && trimmedQuery === debouncedQuery;
  const suggestions = useQuery({
    queryKey: ['products', 'search-suggestions', debouncedQuery],
    queryFn: ({ signal }) =>
      catalogService.getProducts(
        { keyword: debouncedQuery, page: 0, size: 4 },
        signal,
      ),
    enabled: showSuggestions,
    staleTime: 30_000,
    retry: 1,
  });

  const persistHistory = (next: string[]) => {
    setRecentSearches(next);
    try {
      window.localStorage.setItem(
        SEARCH_HISTORY_STORAGE_KEY,
        JSON.stringify(next),
      );
      setStorageUnavailable(false);
    } catch {
      setStorageUnavailable(true);
    }
  };

  const recordSearch = (term: string) => {
    persistHistory(addSearchHistory(recentSearches, term));
  };

  const searchFor = (term: string) => {
    const value = term.trim();
    if (!value) return;
    recordSearch(value);
    onClose();
    navigate(`/products?q=${encodeURIComponent(value)}`);
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    searchFor(query);
  };

  const handleProductClick = () => {
    recordSearch(trimmedQuery);
    onClose();
  };

  return (
    <Dialog
      variant="top"
      title={msg('Search products')}
      onClose={onClose}
      header={
        <span className="text-[21px] leading-7 font-bold tracking-[-0.01em] desk:text-2xl">
          ATELIER
        </span>
      }
    >
      <div className="mx-auto max-w-[928px] px-4 pt-3 pb-8 sm:pt-4 sm:pb-10">
        <form
          role="search"
          onSubmit={handleSubmit}
          className="flex h-12 items-center rounded-full border border-field pr-1 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-ink"
        >
          <input
            type="search"
            data-autofocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={msg('Search products...')}
            aria-label={msg('Search products')}
            className="h-11 min-w-0 flex-1 bg-transparent pl-[18px] outline-none placeholder:text-ink-soft placeholder:opacity-100 focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label={msg('Clear search')}
              onClick={() => setQuery('')}
              className="shop-icon-btn"
            >
              <X className="size-5" aria-hidden />
            </button>
          )}
          <button
            type="submit"
            aria-label={msg('Search')}
            className="shop-icon-btn"
          >
            <Search className="size-[22px]" strokeWidth={1.6} aria-hidden />
          </button>
        </form>

        {storageUnavailable && (
          <p role="status" className="shop-note shop-note-alert mt-3">
            {msg('Allow browser storage to save your search history.')}
          </p>
        )}

        {showSuggestions ? (
          <section className="mt-6" aria-label={msg('Search suggestions')}>
            <h3 className="mb-2 text-sm font-semibold">
              {msg('Search suggestions')}
            </h3>
            {suggestions.isFetching && (
              <p aria-live="polite" className="shop-sub py-4">
                {msg('Searching...')}
              </p>
            )}
            {suggestions.isError && (
              <p role="alert" className="shop-note shop-note-alert">
                {msg('Could not load products')}
              </p>
            )}
            {suggestions.data?.items.length === 0 &&
              !suggestions.isFetching && (
                <p className="shop-sub py-4">{msg('No matching products.')}</p>
              )}
            {suggestions.data && suggestions.data.items.length > 0 && (
              <ul className="divide-y divide-line">
                {suggestions.data.items.map((product) => (
                  <li key={product.id}>
                    <Link
                      to={`/products/${product.slug}`}
                      onClick={handleProductClick}
                      className="flex min-h-20 items-center gap-4 py-2"
                    >
                      <ProductImage
                        src={product.primaryImageUrl}
                        alt={product.name}
                        className="size-16 shrink-0 bg-ground object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block line-clamp-2 text-sm">
                          {product.name}
                        </span>
                        <span className="shop-price mt-1 block text-base">
                          {formatVND(product.minPrice ?? product.basePrice)}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <button
              type="button"
              onClick={() => searchFor(trimmedQuery)}
              className="shop-link mt-4 min-h-11"
            >
              {msg('View all results')}
            </button>
          </section>
        ) : (
          <div className="mt-6 grid gap-8 desk:grid-cols-2 desk:gap-12">
            <section aria-labelledby="popular-searches">
              <h3
                id="popular-searches"
                className="mb-3 text-sm font-semibold uppercase"
              >
                {msg('Popular searches')}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {POPULAR_SEARCHES.map((term) => (
                  <li key={term}>
                    <button
                      type="button"
                      onClick={() => searchFor(term)}
                      className="min-h-11 rounded-full border border-line px-4 text-sm hover:bg-ground"
                    >
                      {term}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {recentSearches.length > 0 && (
              <section aria-labelledby="recent-searches">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <h3
                    id="recent-searches"
                    className="text-sm font-semibold uppercase"
                  >
                    {msg('Recent searches')}
                  </h3>
                  <button
                    type="button"
                    onClick={() => persistHistory([])}
                    className="inline-flex min-h-11 items-center gap-1 text-sm underline-offset-4 hover:underline"
                  >
                    <Trash2 className="size-4" aria-hidden />
                    {msg('Clear history')}
                  </button>
                </div>
                <ul className="divide-y divide-line">
                  {recentSearches.slice(0, MAX_RECENT_SEARCHES).map((term) => (
                    <li
                      key={term}
                      className="flex min-h-11 items-center justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => searchFor(term)}
                        className="min-w-0 flex-1 truncate py-2 text-left text-sm"
                      >
                        {term}
                      </button>
                      <button
                        type="button"
                        aria-label={msg('Remove {0} from search history', term)}
                        onClick={() =>
                          persistHistory(
                            removeSearchHistory(recentSearches, term),
                          )
                        }
                        className="shop-icon-btn size-11 shrink-0"
                      >
                        <X className="size-4" aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={onOpenCategories}
          className="shop-btn-outline mt-8 min-h-11 w-full uppercase"
        >
          {msg('Search by category')}
        </button>
      </div>
    </Dialog>
  );
}
