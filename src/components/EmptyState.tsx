/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AlertCircle,
  FileWarning,
  FilterX,
  RotateCcw,
  SearchX,
} from 'lucide-react';
import { MAX_QUERY_LENGTH } from '../utils/normalize';

export type EmptyStateVariant =
  | 'empty_query'
  | 'no_matches'
  | 'filtered_out'
  | 'invalid_input'
  | 'too_long'
  | 'csv_error';

export interface AlternativeStateMatch {
  state: string;
  count: number;
  matchesCurrentStatus: boolean;
}

interface EmptyStateProps {
  variant: EmptyStateVariant;
  query?: string;
  message?: string;
  details?: string;
  selectedState?: string;
  alternativeStates?: AlternativeStateMatch[];
  unfilteredCount?: number;
  hasActiveFilters?: boolean;
  onClearAllFilters?: () => void;
  onSelectAlternativeState?: (state: string, keepStatus: boolean) => void;
  onClearQuery?: () => void;
  onTrimQuery?: () => void;
  onRetry?: () => void;
  onSelectExample?: (query: string) => void;
}

export function EmptyState({
  variant,
  query,
  message,
  details,
  selectedState,
  alternativeStates = [],
  unfilteredCount = 0,
  hasActiveFilters = false,
  onClearAllFilters,
  onSelectAlternativeState,
  onClearQuery,
  onTrimQuery,
  onRetry,
  onSelectExample,
}: EmptyStateProps) {
  if (variant === 'csv_error') {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-red-50 text-red-700">
          <FileWarning className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-display text-lg font-semibold text-slate-900">
          Unable to load company registry
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          {message ??
            'The company dataset CSV could not be loaded or parsed correctly.'}
        </p>
        {details && (
          <p className="mt-2 font-mono text-xs text-slate-500">{details}</p>
        )}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Retry loading</span>
          </button>
        )}
      </div>
    );
  }

  if (variant === 'too_long') {
    return (
      <div className="rounded-xl border border-amber-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
          Search query is too long
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          {message ??
            `Please keep searches within ${MAX_QUERY_LENGTH} characters for accurate company matching.`}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onTrimQuery && (
            <button
              type="button"
              onClick={onTrimQuery}
              className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Trim to {MAX_QUERY_LENGTH} characters
            </button>
          )}
          {onClearQuery && (
            <button
              type="button"
              onClick={onClearQuery}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear search
            </button>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'invalid_input') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <AlertCircle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
          Invalid search input
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          {message ??
            'Enter letters or digits representing a registered company name, previous name, or CIN.'}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onClearQuery && (
            <button
              type="button"
              onClick={onClearQuery}
              className="cursor-pointer rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Clear search
            </button>
          )}
          {onSelectExample && (
            <button
              type="button"
              onClick={() => onSelectExample('Bluepeak Infra India Limited')}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Search “Bluepeak Infra India Limited”
            </button>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'filtered_out') {
    const hasOtherStates = Boolean(selectedState && alternativeStates.length > 0);
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <FilterX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
          {hasOtherStates
            ? `No matching companies in ${selectedState}`
            : 'No results match your active filters'}
        </h3>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
          {hasOtherStates
            ? `However, ${unfilteredCount.toLocaleString('en-IN')} ${
                unfilteredCount === 1 ? 'company matches' : 'companies match'
              }${query ? ` “${query}”` : ' your current scope'} in other states:`
            : unfilteredCount > 0
              ? `${unfilteredCount.toLocaleString('en-IN')} ${
                  unfilteredCount === 1 ? 'company matches' : 'companies match'
                }${query ? ` “${query}”` : ' the current scope'}, but none match the selected state and status filters.`
              : 'No records match this combination of filters.'}
        </p>

        {hasOtherStates && onSelectAlternativeState && (
          <div className="mx-auto mt-4 flex max-w-xl flex-wrap items-center justify-center gap-2">
            {alternativeStates.map((alt) => (
              <button
                key={alt.state}
                type="button"
                onClick={() =>
                  onSelectAlternativeState(alt.state, alt.matchesCurrentStatus)
                }
                className="cursor-pointer rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:border-blue-300 hover:bg-blue-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                {alt.state} ({alt.count})
                {!alt.matchesCurrentStatus ? ' · all statuses' : ''}
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {onClearAllFilters && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="cursor-pointer rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Remove active filters
            </button>
          )}
          {query && onClearQuery && (
            <button
              type="button"
              onClick={onClearQuery}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear search
            </button>
          )}
        </div>
      </div>
    );
  }

  if (variant === 'no_matches') {
    return (
      <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center sm:px-10">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-600">
          <SearchX className="h-5 w-5" aria-hidden="true" />
        </div>
        <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
          No matching companies found
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
          We couldn’t find any company record matching{' '}
          {query ? (
            <span className="font-semibold text-slate-900">“{query}”</span>
          ) : (
            'your query'
          )}
          .
        </p>

        <ul className="mx-auto mt-5 max-w-sm space-y-1.5 text-left text-sm text-slate-600">
          <li>• Check spelling or try a shorter part of the name.</li>
          <li>• Try searching by the company’s previous registered name.</li>
          <li>• Search using the full or partial CIN (e.g. U63241 or MH2019).</li>
          <li>• Remove active state or status filters to broaden results.</li>
        </ul>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {onClearQuery && (
            <button
              type="button"
              onClick={onClearQuery}
              className="cursor-pointer rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Clear search
            </button>
          )}
          {hasActiveFilters && onClearAllFilters && (
            <button
              type="button"
              onClick={onClearAllFilters}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Remove active filters
            </button>
          )}
        </div>
      </div>
    );
  }

  // Fallback empty_query state
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
      <h3 className="font-display text-lg font-semibold text-slate-900">
        Start searching Indian company records
      </h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
        Enter a registered name, previous company name, or CIN in the search bar
        above.
      </p>
      {onSelectExample && (
        <button
          type="button"
          onClick={() => onSelectExample('Kaveriya Trading Private Limited')}
          className="mt-5 cursor-pointer rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          Search sample company
        </button>
      )}
    </div>
  );
}
