import { msg } from '../../../shared/i18n/language.ts';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search } from 'lucide-react';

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

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredOptions = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return options;
    return options.filter((opt) => opt.name.toLowerCase().includes(normalized));
  }, [options, query]);

  const handleToggle = () => {
    if (disabled) return;
    setIsOpen((prev) => {
      if (!prev) setQuery('');
      return !prev;
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-semibold text-ink"
      >
        {label}
      </label>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`flex w-full items-center justify-between rounded-xs border px-3.5 py-2.5 text-left text-sm transition ${
          disabled
            ? 'cursor-not-allowed border-line bg-mist-light text-ink-soft'
            : 'cursor-pointer border-field bg-white text-ink hover:border-field focus:border-wine focus:outline-none'
        } ${error ? 'border-danger/40' : ''}`}
      >
        <span className={value ? 'text-ink' : 'text-ink-soft'}>
          {value || placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-ink-soft" />
      </button>

      {isOpen && !disabled && (
        <div className="absolute z-50 mt-1.5 w-full rounded-xs border border-line bg-white shadow-[0_16px_48px_rgb(36_18_26/0.16)]">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search className="h-3.5 w-3.5 text-ink-soft" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={msg('Search {0}...', label.toLowerCase())}
              autoFocus
              className="w-full text-sm text-ink placeholder:text-ink-soft focus:outline-none"
            />
          </div>
          <ul className="max-h-48 overflow-y-auto py-1">
            {filteredOptions.length === 0 ? (
              <li className="px-3.5 py-2 text-sm text-ink-soft">
                {msg('No matching results')}
              </li>
            ) : (
              filteredOptions.map((opt) => (
                <li key={opt.code}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.name);
                      setIsOpen(false);
                    }}
                    className={`w-full px-3.5 py-2 text-left text-sm transition hover:bg-mist-light cursor-pointer ${
                      value === opt.name
                        ? 'bg-mist-light font-semibold text-ink'
                        : 'text-ink'
                    }`}
                  >
                    {opt.name}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>
      )}

      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </div>
  );
};
