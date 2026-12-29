/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import { Search, X } from 'lucide-react';
import { MAX_QUERY_LENGTH } from '../utils/normalize';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit?: () => void;
  onClear: () => void;
  placeholder?: string;
  disabled?: boolean;
  isTooLong?: boolean;
}

export function SearchBar({
  value,
  onChange,
  onSubmit,
  onClear,
  placeholder = 'Search by registered name, previous name, or CIN…',
  disabled = false,
  isTooLong = false,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: pressing "/" focuses the search bar when not typing elsewhere
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        target?.isContentEditable;
      if (isEditable) return;

      event.preventDefault();
      inputRef.current?.focus();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSubmit?.();
    inputRef.current?.blur();
  };

  return (
    <form onSubmit={handleFormSubmit} role="search" className="w-full">
      <label htmlFor="company-search-input" className="sr-only">
        Search Indian company records
      </label>
      <div
        className={`group flex w-full items-center gap-2 rounded-xl border bg-white p-1.5 shadow-sm transition-all duration-150 ${
          isTooLong
            ? 'border-amber-500 ring-2 ring-amber-500/15'
            : 'border-slate-300 focus-within:border-blue-700 focus-within:ring-4 focus-within:ring-blue-700/10'
        }`}
      >
        <div className="flex flex-1 items-center gap-3 pl-3">
          <Search
            className="h-5 w-5 shrink-0 text-slate-400 transition-colors group-focus-within:text-blue-700"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            id="company-search-input"
            type="text"
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={isTooLong || undefined}
            aria-describedby={isTooLong ? 'search-limit-hint' : undefined}
            className="w-full min-w-0 bg-transparent py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed sm:text-[17px]"
          />
        </div>

        {value.length > 0 && (
          <button
            type="button"
            onClick={() => {
              onClear();
              inputRef.current?.focus();
            }}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}

        <button
          type="submit"
          disabled={disabled}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:px-6"
        >
          Search
        </button>
      </div>

      {value.length > MAX_QUERY_LENGTH - 20 && (
        <div
          id="search-limit-hint"
          className={`mt-2 flex items-center justify-between text-xs fs-tabular ${
            isTooLong ? 'text-amber-700 font-medium' : 'text-slate-500'
          }`}
        >
          <span>
            {isTooLong
              ? `Query exceeds the ${MAX_QUERY_LENGTH}-character limit. Trim to search.`
              : `Approaching maximum query length (${MAX_QUERY_LENGTH} characters).`}
          </span>
          <span className="font-mono">
            {value.length} / {MAX_QUERY_LENGTH}
          </span>
        </div>
      )}
    </form>
  );
}
