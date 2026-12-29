/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search, X } from 'lucide-react';

export interface FilterSelectOption {
  value: string;
  label: string;
  count?: number;
  toneClass?: string;
}

interface FilterSelectProps {
  id: string;
  label: string;
  value: string;
  allLabel: string;
  options: FilterSelectOption[];
  onChange: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  totalCount?: number;
  disabled?: boolean;
  icon?: React.ReactNode;
}

/**
 * Accessible searchable dropdown filter styled as an integrated search-bar segment.
 * Supports type-to-filter, keyboard navigation, Escape/click-outside dismissal,
 * and quick clear back to "All".
 */
export function FilterSelect({
  id,
  label,
  value,
  allLabel,
  options,
  onChange,
  searchable = false,
  searchPlaceholder = 'Type to filter…',
  totalCount,
  disabled = false,
  icon,
}: FilterSelectProps) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  const visibleOptions = useMemo(() => {
    const query = filterText.trim().toLowerCase();
    const list: FilterSelectOption[] = [
      { value: '', label: allLabel, count: totalCount },
      ...options,
    ];
    if (!query) return list;
    return list.filter((opt) => opt.label.toLowerCase().includes(query));
  }, [allLabel, filterText, options, totalCount]);

  useEffect(() => {
    if (!open) {
      setFilterText('');
      setHighlightedIndex(-1);
      return;
    }
    if (searchable) {
      window.setTimeout(() => searchInputRef.current?.focus(), 0);
    }
  }, [open, searchable]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!open) {
      if (
        event.key === 'ArrowDown' ||
        event.key === 'Enter' ||
        event.key === ' '
      ) {
        event.preventDefault();
        setOpen(true);
      }
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        prev < visibleOptions.length - 1 ? prev + 1 : 0,
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        prev > 0 ? prev - 1 : visibleOptions.length - 1,
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (highlightedIndex >= 0 && visibleOptions[highlightedIndex]) {
        handleSelect(visibleOptions[highlightedIndex].value);
      } else if (visibleOptions.length === 1) {
        handleSelect(visibleOptions[0].value);
      }
    }
  };

  const displayLabel = selectedOption ? selectedOption.label : allLabel;

  return (
    <div ref={containerRef} className="relative min-w-0">
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        className={`flex h-full min-h-[54px] w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? 'bg-slate-100/90' : 'hover:bg-slate-50'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {icon && (
            <span className="shrink-0 text-slate-400" aria-hidden="true">
              {icon}
            </span>
          )}
          <div className="min-w-0">
            <span className="block text-[11px] font-semibold leading-tight text-slate-500">
              {label}
            </span>
            <span
              className={`mt-0.5 block truncate text-sm font-semibold leading-tight ${
                selectedOption?.toneClass
                  ? selectedOption.toneClass
                  : selectedOption
                    ? 'text-slate-900'
                    : 'text-slate-700'
              }`}
            >
              {displayLabel}
            </span>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {value && (
            <span
              role="button"
              tabIndex={-1}
              aria-label={`Clear ${label.toLowerCase()} filter`}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-200/80 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
          )}
          <ChevronDown
            className={`h-4 w-4 text-slate-400 transition-transform duration-150 ${
              open ? 'rotate-180 text-blue-700' : ''
            }`}
            aria-hidden="true"
          />
        </div>
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 min-w-[230px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
          {searchable && (
            <div className="border-b border-slate-100 p-2">
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 focus-within:border-blue-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-600/10">
                <Search
                  className="h-3.5 w-3.5 shrink-0 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={filterText}
                  onChange={(e) => {
                    setFilterText(e.target.value);
                    setHighlightedIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={searchPlaceholder}
                  className="w-full min-w-0 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-sm"
                />
                {filterText && (
                  <button
                    type="button"
                    onClick={() => setFilterText('')}
                    className="cursor-pointer text-slate-400 hover:text-slate-700"
                    aria-label="Clear filter text"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          <ul
            id={`${id}-listbox`}
            role="listbox"
            aria-label={label}
            className="max-h-64 overflow-y-auto py-1.5"
          >
            {visibleOptions.length === 0 ? (
              <li className="px-3.5 py-4 text-center text-xs text-slate-500">
                No matching {label.toLowerCase()}
              </li>
            ) : (
              visibleOptions.map((opt, idx) => {
                const isSelected = opt.value === value;
                const isHighlighted = idx === highlightedIndex;
                return (
                  <li key={opt.value || '__all__'} role="option" aria-selected={isSelected}>
                    <button
                      type="button"
                      onClick={() => handleSelect(opt.value)}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2 text-left text-sm transition-colors ${
                        isSelected
                          ? 'bg-blue-50 font-semibold text-blue-800'
                          : isHighlighted
                            ? 'bg-slate-50 text-slate-900'
                            : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`truncate ${
                            !isSelected && opt.toneClass ? opt.toneClass : ''
                          }`}
                        >
                          {opt.label}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        {typeof opt.count === 'number' && (
                          <span
                            className={`font-mono text-xs fs-tabular ${
                              isSelected ? 'text-blue-700' : 'text-slate-400'
                            }`}
                          >
                            {opt.count}
                          </span>
                        )}
                        {isSelected && (
                          <Check
                            className="h-3.5 w-3.5 text-blue-700"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
