/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';
import type {
  QuickViewMode,
  SearchOutcome,
  SearchResultItem,
  SortOption,
} from '../types/company';
import {
  formatIncorporationDate,
  formatInrCompact,
  formatInrExact,
} from '../utils/normalize';
import { CompanyCard } from './CompanyCard';
import { EmptyState } from './EmptyState';
import { HighlightText } from './HighlightText';

const PAGE_SIZE = 24;

interface CompanyResultsProps {
  outcome: SearchOutcome;
  rawQuery: string;
  emptySubmittedNotice: boolean;
  selectedState: string;
  selectedStatus: string;
  quickView: QuickViewMode;
  sortBy: SortOption;
  onSortChange: (sort: SortOption) => void;
  onQuickViewChange: (view: QuickViewMode) => void;
  onClearState: () => void;
  onClearStatus: () => void;
  onClearQuickView: () => void;
  onClearAllFilters: () => void;
  onSelectAlternativeState: (state: string, keepStatus: boolean) => void;
  onClearQuery: () => void;
  onTrimQuery: () => void;
  onSelectExample: (example: string) => void;
  onSelectCompany: (item: SearchResultItem) => void;
  onFilterSameName: (companyName: string) => void;
}

const STATUS_STYLE: Record<string, string> = {
  Active: 'text-emerald-700',
  Amalgamated: 'text-blue-700',
  'Under Liquidation': 'text-amber-700',
  'Strike Off': 'text-red-700',
};

export function CompanyResults({
  outcome,
  rawQuery,
  emptySubmittedNotice,
  selectedState,
  selectedStatus,
  quickView,
  sortBy,
  onSortChange,
  onQuickViewChange,
  onClearState,
  onClearStatus,
  onClearQuickView,
  onClearAllFilters,
  onSelectAlternativeState,
  onClearQuery,
  onTrimQuery,
  onSelectExample,
  onSelectCompany,
  onFilterSameName,
}: CompanyResultsProps) {
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [page, setPage] = useState(1);

  const {
    validation,
    results,
    unfilteredMatchCount,
    stateCounts,
    allMatchingStateCounts,
  } = outcome;
  const totalPages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));

  // Build other-state suggestions when selected state yields zero results
  const alternativeStates = selectedState
    ? Object.entries(allMatchingStateCounts)
        .filter(([st, cnt]) => st !== selectedState && cnt > 0)
        .map(([st, totalCnt]) => {
          const statusCnt = stateCounts[st] ?? 0;
          return {
            state: st,
            count: statusCnt > 0 ? statusCnt : totalCnt,
            matchesCurrentStatus: !selectedStatus || statusCnt > 0,
          };
        })
        .sort(
          (a, b) =>
            Number(b.matchesCurrentStatus) - Number(a.matchesCurrentStatus) ||
            b.count - a.count ||
            a.state.localeCompare(b.state),
        )
    : [];

  // Reset pagination whenever search query, filters, or sort order changes
  useEffect(() => {
    setPage(1);
  }, [rawQuery, selectedState, selectedStatus, quickView, sortBy]);

  const startIndex = (page - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, results.length);
  const pageItems = results.slice(startIndex, endIndex);

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    document
      .getElementById('results-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (validation.status === 'too_long') {
    return (
      <EmptyState
        variant="too_long"
        query={rawQuery}
        message={validation.message}
        onTrimQuery={onTrimQuery}
        onClearQuery={onClearQuery}
      />
    );
  }

  if (validation.status === 'invalid_chars') {
    return (
      <EmptyState
        variant="invalid_input"
        query={rawQuery}
        message={validation.message}
        onClearQuery={onClearQuery}
        onSelectExample={onSelectExample}
      />
    );
  }

  const hasFilters = Boolean(
    selectedState || selectedStatus || quickView !== 'all',
  );
  const isSearching = validation.status === 'valid';

  const quickViewLabel =
    quickView === 'renamed'
      ? 'Renamed entities'
      : quickView === 'duplicates'
        ? 'Shared registered names'
        : null;

  return (
    <div id="results-section" className="scroll-mt-24">
      {/* Unified full-width results toolbar */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 fs-tabular">
              {results.length.toLocaleString('en-IN')}{' '}
              {results.length === 1 ? 'company' : 'companies'}
            </h2>
            {isSearching ? (
              <span className="truncate text-sm text-slate-600">
                matching{' '}
                <span className="font-semibold text-slate-900">
                  “{validation.trimmed}”
                </span>
              </span>
            ) : (
              <span className="text-sm text-slate-600">
                {selectedState ? `in ${selectedState}` : 'across all states'}
                {selectedStatus ? ` · ${selectedStatus}` : ''}
              </span>
            )}
          </div>

          {hasFilters && unfilteredMatchCount > results.length && (
            <p className="mt-1 text-xs text-slate-500 fs-tabular">
              Filtered from {unfilteredMatchCount.toLocaleString('en-IN')}{' '}
              {isSearching ? 'matching records' : 'records'}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented scope control */}
          <div
            className="inline-flex items-center rounded-lg bg-slate-200/70 p-0.5"
            role="group"
            aria-label="Record scope"
          >
            {[
              { id: 'all' as QuickViewMode, label: 'All' },
              { id: 'renamed' as QuickViewMode, label: 'Renamed' },
              { id: 'duplicates' as QuickViewMode, label: 'Shared names' },
            ].map((tab) => {
              const active = quickView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onQuickViewChange(tab.id)}
                  aria-pressed={active}
                  className={`cursor-pointer whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'bg-white font-semibold text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Sort selector */}
          <div className="flex items-center gap-2">
            <label
              htmlFor="sort-select"
              className="hidden text-xs font-medium text-slate-500 sm:inline"
            >
              Sort
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 shadow-xs focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15 sm:text-sm"
            >
              <option value="relevance">Most relevant</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="capital_desc">Paid-up capital (High–Low)</option>
              <option value="capital_asc">Paid-up capital (Low–High)</option>
              <option value="incorporated_desc">Newest incorporated</option>
              <option value="incorporated_asc">Oldest incorporated</option>
            </select>
          </div>

          {/* Cards vs Table toggle */}
          <div
            className="inline-flex rounded-lg bg-slate-200/70 p-0.5"
            role="group"
            aria-label="Results layout"
          >
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-pressed={viewMode === 'cards'}
              title="Card view"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'cards'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              title="Table view"
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                viewMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Table</span>
            </button>
          </div>
        </div>
      </div>

      {/* Explicit empty-search guidance banner when blank search is submitted */}
      {emptySubmittedNotice && !isSearching && (
        <div
          role="status"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-blue-200 bg-blue-50/80 px-4 py-3 text-sm text-blue-950"
        >
          <div className="flex items-start gap-2.5">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-blue-700"
              aria-hidden="true"
            />
            <p>
              Enter a registered company name, previous name, or CIN above to
              rank matches by relevance. Showing matching registry records below.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectExample('Everline Foods Pvt Ltd')}
            className="cursor-pointer whitespace-nowrap text-xs font-semibold text-blue-700 hover:underline"
          >
            Try an example
          </button>
        </div>
      )}

      {/* Active filter chips (removable buttons) */}
      {hasFilters && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500">
            Active filters:
          </span>
          {quickViewLabel && (
            <button
              type="button"
              onClick={onClearQuickView}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <span>{quickViewLabel}</span>
              <X className="h-3 w-3 text-slate-500" aria-hidden="true" />
            </button>
          )}
          {selectedState && (
            <button
              type="button"
              onClick={onClearState}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <span>State: {selectedState}</span>
              <X className="h-3 w-3 text-slate-500" aria-hidden="true" />
            </button>
          )}
          {selectedStatus && (
            <button
              type="button"
              onClick={onClearStatus}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50"
            >
              <span>Status: {selectedStatus}</span>
              <X className="h-3 w-3 text-slate-500" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClearAllFilters}
            className="ml-1 cursor-pointer text-xs font-semibold text-blue-700 hover:underline"
          >
            Clear all filters
          </button>
        </div>
      )}

      {/* Results body */}
      {results.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            variant={
              unfilteredMatchCount > 0 && hasFilters
                ? 'filtered_out'
                : isSearching
                  ? 'no_matches'
                  : 'empty_query'
            }
            query={validation.trimmed}
            selectedState={selectedState}
            alternativeStates={alternativeStates}
            unfilteredCount={unfilteredMatchCount}
            hasActiveFilters={hasFilters}
            onClearAllFilters={onClearAllFilters}
            onSelectAlternativeState={onSelectAlternativeState}
            onClearQuery={onClearQuery}
            onSelectExample={onSelectExample}
          />
        </div>
      ) : (
        <>
          {viewMode === 'cards' ? (
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((item) => (
                <CompanyCard
                  key={item.company.companyNumber}
                  item={item}
                  onSelect={onSelectCompany}
                  onFilterSameName={onFilterSameName}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600">
                      <th className="px-4 py-3">CIN</th>
                      <th className="px-4 py-3">Company name</th>
                      <th className="px-4 py-3">State</th>
                      <th className="px-4 py-3">Incorporated</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Paid-up capital</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pageItems.map((item) => {
                      const { company, matchedField, highlightRanges } = item;
                      const statusColor =
                        STATUS_STYLE[company.status] ?? 'text-slate-700';

                      return (
                        <tr
                          key={company.companyNumber}
                          onClick={() => onSelectCompany(item)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectCompany(item);
                            }
                          }}
                          tabIndex={0}
                          className="cursor-pointer transition-colors hover:bg-blue-50/40 focus:bg-blue-50/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-600"
                        >
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-slate-900 fs-tabular">
                            {matchedField === 'cin' ? (
                              <HighlightText
                                text={company.companyNumber}
                                ranges={highlightRanges}
                              />
                            ) : (
                              company.companyNumber
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="font-semibold text-slate-900">
                              {matchedField === 'name' ? (
                                <HighlightText
                                  text={company.name}
                                  ranges={highlightRanges}
                                />
                              ) : (
                                company.name
                              )}
                            </div>
                            {company.oldName && (
                              <div className="mt-0.5 text-xs text-slate-500">
                                Formerly{' '}
                                {matchedField === 'old_name' ? (
                                  <HighlightText
                                    text={company.oldName}
                                    ranges={highlightRanges}
                                  />
                                ) : (
                                  company.oldName
                                )}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700">
                            {company.state}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700 fs-tabular">
                            {formatIncorporationDate(company.incorporated)}
                          </td>
                          <td
                            className={`whitespace-nowrap px-4 py-3 text-xs font-semibold ${statusColor}`}
                          >
                            {company.status}
                          </td>
                          <td
                            className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs font-semibold text-slate-900 fs-tabular"
                            title={formatInrExact(company.paidUpCapitalInr)}
                          >
                            {formatInrCompact(company.paidUpCapitalInr)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row">
              <p className="text-xs text-slate-600 fs-tabular">
                Showing{' '}
                <span className="font-semibold text-slate-900">
                  {startIndex + 1}–{endIndex}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-slate-900">
                  {results.length.toLocaleString('en-IN')}
                </span>{' '}
                companies
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePageChange(page - 1)}
                  disabled={page === 1}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Previous</span>
                </button>

                <span className="px-2 font-mono text-xs text-slate-600 fs-tabular">
                  Page {page} of {totalPages}
                </span>

                <button
                  type="button"
                  onClick={() => handlePageChange(page + 1)}
                  disabled={page === totalPages}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
