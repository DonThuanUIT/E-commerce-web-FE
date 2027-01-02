import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { normalizeDivisionName } from '../data/vietnamProvinces';

interface OptionItem {
  code: string;
  name: string;
}

interface SearchableSelectProps {
  id: string;
  label: string;
  value: string;
  options: OptionItem[];
  placeholder: string;
  disabled?: boolean;
  error?: string;
  onChange: (value: string) => void;
}

/**
 * Searchable dropdown selector for Province / District / Ward.
 */
export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  id,
  label,
  value,
  options,
  placeholder,
  disabled = false,
  error,
  onChange,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    // `click`, not `mousedown`: the list is in the page flow, so closing it earlier would
    // move the pressed control away before the click lands.
    document.addEventListener('click', handleOutside);
    return () => document.removeEventListener('click', handleOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const normalized = normalizeDivisionName(query);
    if (!normalized) return options;
    return options.filter((opt) =>
      normalizeDivisionName(opt.name).includes(normalized),
    );
  }, [options, query]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      if (!prev) setQuery('');
      return !prev;
    });
  };

  const close = () => {
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div
      ref={containerRef}
      className="min-w-0"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return;
        // Close the list only, not the dialog around it.
        event.preventDefault();
        event.stopPropagation();
        close();
      }}
    >
      <label htmlFor={id} className="shop-label">
        {label}
      </label>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        aria-expanded={isOpen && !disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className="shop-input flex cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-default"
      >
        <span className={`truncate ${value ? '' : 'text-ink-soft'}`}>
          {value || placeholder}
        </span>
        <ChevronDown
          className={`size-4 flex-none transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          strokeWidth={1.6}
          aria-hidden
        />
      </button>

      {isOpen && !disabled && (
        <div
          ref={(node) => node?.scrollIntoView({ block: 'nearest' })}
          className="shop-in border border-t-0 border-ink"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={msg('Search {0}...', label.toLowerCase())}
            aria-label={msg('Search {0}...', label.toLowerCase())}
            autoFocus
            className="shop-input h-11 border-0 border-b border-line"
          />
          <ul className="max-h-55 overflow-y-auto">
            {filteredOptions.length === 0 ? (
              <li className="px-3.5 py-3 text-ink-soft">
                {msg('No matching results')}
              </li>
            ) : (
              filteredOptions.map((opt) => (
                <li key={opt.code}>
                  <button
                    type="button"
                    aria-pressed={value === opt.name}
                    onClick={() => {
                      onChange(opt.name);
                      close();
                    }}
                    className="block min-h-11 w-full cursor-pointer px-3.5 py-2 text-left hover:bg-ground aria-pressed:bg-ground"
                  >
                    {opt.name}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {error && (
        <p id={`${id}-error`} className="shop-error">
          {error}
        </p>
      )}
    </div>
  );
};
