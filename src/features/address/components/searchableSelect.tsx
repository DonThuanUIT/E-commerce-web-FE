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
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={`field flex cursor-pointer items-center justify-between gap-2 text-left ${
          error ? 'border-danger' : ''
        }`}
      >
        <span className={value ? 'text-ink' : 'text-ink-soft'}>
          {value || placeholder}
        </span>
        <ChevronDown className="size-4 shrink-0 text-ink-soft" />
      </button>

      {isOpen && !disabled && (
        <div className="dialog-panel absolute z-50 mt-1.5 w-full border border-line">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search className="h-3.5 w-3.5 text-ink-soft" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={msg('Search {0}...', label.toLowerCase())}
              autoFocus
              className="min-h-10 w-full text-base placeholder:text-ink-soft"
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
                    className={`min-h-11 w-full px-3.5 py-2 text-left text-sm -outline-offset-2 transition hover:bg-mist-light cursor-pointer ${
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

      {error && <p className="field-error">{error}</p>}
    </div>
  );
};
