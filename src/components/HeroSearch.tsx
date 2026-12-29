/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';
import { Building2, MapPin, Search, X } from 'lucide-react';
import type { DatasetStats } from '../types/company';
import { MAX_QUERY_LENGTH } from '../utils/normalize';
import { FilterSelect } from './FilterSelect';

interface SearchExample {
  label: string;
  query: string;
  hint: string;
}

const SEARCH_EXAMPLES: SearchExample[] = [
  {
    label: 'Manthan Logistics Private Limited',
    query: 'Manthan Logistics Private Limited',
    hint: 'Duplicate name',
  },
  {
    label: 'Everline Foods Pvt Ltd',
    query: 'Everline Foods Pvt Ltd',
    hint: 'Previous name',
  },
  {
    label: 'U63241UP2023PTC100000',
    query: 'U63241UP2023PTC100000',
    hint: 'Exact CIN',
  },
  {
    label: 'MH2019',
    query: 'MH2019',
    hint: 'Partial CIN',
  },
  {
    label: 'Kaveriya Trding',
    query: 'Kaveriya Trding',
    hint: 'Spelling typo',
  },
];

const STATUS_TONE: Record<string, string> = {
  Active: 'text-emerald-700',
  Amalgamated: 'text-blue-700',
  'Under Liquidation': 'text-amber-700',
  'Strike Off': 'text-red-700',
};

interface HeroSearchProps {
  query: string;
  onQueryChange: (value: string) => void;
  onClearQuery: () => void;
  onSearchSubmit: () => void;
  onSelectExample: (exampleQuery: string) => void;
  stats: DatasetStats | null;
  selectedState: string;
  selectedStatus: string;
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onClearAllFilters: () => void;
  isLoading: boolean;
  isTooLong: boolean;
}

export function HeroSearch({
  query,
  onQueryChange,
  onClearQuery,
  onSearchSubmit,
  onSelectExample,
  stats,
  selectedState,
  selectedStatus,
  stateCounts,
  statusCounts,
  onStateChange,
  onStatusChange,
  onClearAllFilters,
  isLoading,
  isTooLong,
}: HeroSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: pressing "/" focuses the search input when not editing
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
    onSearchSubmit();
    inputRef.current?.blur();
  };

  const stateOptions = (stats?.states ?? []).map((state) => ({
    value: state,
    label: state,
    count: stateCounts[state] ?? 0,
  }));

  const statusOptions = (stats?.statuses ?? []).map((status) => ({
    value: status,
    label: status,
    count: statusCounts[status] ?? 0,
    toneClass: STATUS_TONE[status],
  }));

  const totalForStates = Object.values(stateCounts).reduce((a, b) => a + b, 0);
  const totalForStatuses = Object.values(statusCounts).reduce((a, b) => a + b, 0);
  const hasAnyFilter = Boolean(selectedState || selectedStatus);

  return (
    <section className="relative overflow-x-clip bg-gradient-to-b from-[#0B192C] via-[#0F2540] to-[#132F52] text-white">
      <div
        aria-hidden="true"
        className="fs-hero-grid pointer-events-none absolute inset-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[900px] -translate-x-1/2 rounded-full bg-blue-500/15 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-11 sm:px-6 sm:pb-14 sm:pt-14 lg:px-8 lg:pb-16 lg:pt-16">
        <div className="max-w-3xl">
          <p className="text-sm font-medium tracking-[0.015em] text-blue-300">
            Indian Corporate Intelligence · Open access, no sign-in required
          </p>

          <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.02em] text-white sm:text-4xl lg:text-[46px] lg:leading-[1.1] [text-wrap:balance]">
            Find the right company. Every time.
          </h1>

          <p className="mt-3.5 max-w-2xl text-base leading-relaxed tracking-[0.005em] text-slate-300 sm:text-lg">
            Search Indian company records by registered name, previous name, or
            CIN — and narrow instantly by state or filing status.
          </p>
        </div>

        {/* Unified Floating Command Bar: Search + State + Company status + Search CTA */}
        <form
          onSubmit={handleFormSubmit}
          role="search"
          className="mt-8 w-full"
        >
          <div
            className={`grid grid-cols-1 items-stretch gap-1.5 rounded-2xl bg-white p-2 text-slate-900 shadow-2xl shadow-slate-950/35 ring-1 transition-all duration-150 lg:grid-cols-[minmax(0,1.8fr)_minmax(190px,0.8fr)_minmax(190px,0.8fr)_auto] lg:gap-0 lg:divide-x lg:divide-slate-200 ${
              isTooLong
                ? 'ring-2 ring-amber-400'
                : 'ring-white/20 focus-within:ring-2 focus-within:ring-blue-400'
            }`}
          >
            {/* Segment 1: Main Company / CIN Search */}
            <div className="flex min-h-[54px] items-center gap-3 px-3.5 lg:pr-3">
              <Search
                className="h-5 w-5 shrink-0 text-blue-700"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor="company-search-input"
                  className="block text-[11px] font-semibold leading-tight text-slate-500"
                >
                  Company name or CIN
                </label>
                <input
                  ref={inputRef}
                  id="company-search-input"
                  type="text"
                  value={query}
                  disabled={isLoading}
                  onChange={(e) => onQueryChange(e.target.value)}
                  placeholder="Registered name, previous name, or CIN…"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={isTooLong || undefined}
                  aria-describedby={isTooLong ? 'search-limit-hint' : undefined}
                  className="mt-0.5 w-full min-w-0 bg-transparent text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none disabled:cursor-not-allowed sm:text-[15px]"
                />
              </div>

              {query.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    onClearQuery();
                    inputRef.current?.focus();
                  }}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Segment 2: Searchable State Filter Bar */}
            <div className="border-t border-slate-100 pt-1 lg:border-t-0 lg:px-1.5 lg:pt-0">
              <FilterSelect
                id="hero-state-filter"
                label="State"
                value={selectedState}
                allLabel="All states"
                options={stateOptions}
                onChange={onStateChange}
                searchable
                searchPlaceholder="Search state…"
                totalCount={totalForStates}
                disabled={isLoading || !stats}
                icon={<MapPin className="h-4 w-4" />}
              />
            </div>

            {/* Segment 3: Company Status Filter Bar */}
            <div className="border-t border-slate-100 pt-1 lg:border-t-0 lg:px-1.5 lg:pt-0">
              <FilterSelect
                id="hero-status-filter"
                label="Company status"
                value={selectedStatus}
                allLabel="All statuses"
                options={statusOptions}
                onChange={onStatusChange}
                searchable
                searchPlaceholder="Filter status…"
                totalCount={totalForStatuses}
                disabled={isLoading || !stats}
                icon={<Building2 className="h-4 w-4" />}
              />
            </div>

            {/* Segment 4: Primary Submit CTA */}
            <div className="flex items-stretch pt-1 lg:pl-2 lg:pt-0">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-700 px-7 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 lg:min-h-[54px]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
                <span>Search</span>
              </button>
            </div>
          </div>

          {query.length > MAX_QUERY_LENGTH - 20 && (
            <div
              id="search-limit-hint"
              className={`mt-2.5 flex items-center justify-between text-xs fs-tabular ${
                isTooLong ? 'font-medium text-amber-300' : 'text-slate-300'
              }`}
            >
              <span>
                {isTooLong
                  ? `Query exceeds the ${MAX_QUERY_LENGTH}-character limit. Trim to search.`
                  : `Approaching maximum query length (${MAX_QUERY_LENGTH} characters).`}
              </span>
              <span className="font-mono">
                {query.length} / {MAX_QUERY_LENGTH}
              </span>
            </div>
          )}
        </form>

        {/* Quick examples + clear filters link */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 sm:text-[13px]">
            <span className="font-medium text-slate-200">Try searching:</span>
            {SEARCH_EXAMPLES.map((example) => (
              <button
                key={example.query}
                type="button"
                onClick={() => onSelectExample(example.query)}
                disabled={isLoading}
                className="cursor-pointer rounded-md border border-white/15 bg-white/8 px-2.5 py-1 text-left font-medium text-slate-100 transition-colors duration-150 hover:border-white/30 hover:bg-white/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-50"
                title={`Example: ${example.hint}`}
              >
                {example.label}
              </button>
            ))}
          </div>

          {hasAnyFilter && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="cursor-pointer whitespace-nowrap text-xs font-semibold text-blue-300 transition-colors hover:text-white hover:underline focus:outline-none focus-visible:underline"
            >
              Clear state &amp; status filters
            </button>
          )}
        </div>

        {/* Live registry coverage metrics computed directly from CSV */}
        {stats && (
          <div className="mt-8 grid grid-cols-2 gap-4 border-t border-white/12 pt-6 sm:grid-cols-4 sm:gap-6">
            <div>
              <p className="font-mono text-2xl font-semibold text-white fs-tabular">
                {stats.totalCompanies.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-xs tracking-[0.01em] text-slate-300">
                Registered entities
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white fs-tabular">
                {stats.activeCount.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-xs tracking-[0.01em] text-slate-300">
                Active companies
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white fs-tabular">
                {stats.states.length}
              </p>
              <p className="mt-0.5 text-xs tracking-[0.01em] text-slate-300">
                Indian states covered
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold text-white fs-tabular">
                {stats.withOldNameCount.toLocaleString('en-IN')}
              </p>
              <p className="mt-0.5 text-xs tracking-[0.01em] text-slate-300">
                With previous names
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
