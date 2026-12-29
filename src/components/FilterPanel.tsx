/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { X } from 'lucide-react';
import type { QuickViewMode } from '../types/company';

interface FilterPanelProps {
  states: string[];
  statuses: string[];
  selectedState: string;
  selectedStatus: string;
  quickView: QuickViewMode;
  stateCounts: Record<string, number>;
  statusCounts: Record<string, number>;
  onStateChange: (state: string) => void;
  onStatusChange: (status: string) => void;
  onQuickViewChange: (view: QuickViewMode) => void;
  onClearAll: () => void;
  hasActiveFilters: boolean;
  /** Optional mobile drawer close handler */
  onCloseDrawer?: () => void;
}

const STATUS_DOT_COLOR: Record<string, string> = {
  Active: 'text-emerald-700',
  Amalgamated: 'text-blue-700',
  'Under Liquidation': 'text-amber-700',
  'Strike Off': 'text-red-700',
};

export function FilterPanel({
  states,
  statuses,
  selectedState,
  selectedStatus,
  quickView,
  stateCounts,
  statusCounts,
  onStateChange,
  onStatusChange,
  onQuickViewChange,
  onClearAll,
  hasActiveFilters,
  onCloseDrawer,
}: FilterPanelProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Filters
        </h2>
        <div className="flex items-center gap-3">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearAll}
              className="cursor-pointer text-xs font-semibold text-blue-700 transition-colors hover:text-blue-900 focus:outline-none focus-visible:underline"
            >
              Clear all
            </button>
          )}
          {onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              aria-label="Close filters"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Record Scope */}
      <div>
        <p className="mb-2.5 text-xs font-semibold text-slate-600">
          Record scope
        </p>
        <div className="flex flex-col gap-1">
          {[
            { id: 'all' as QuickViewMode, label: 'All companies' },
            { id: 'renamed' as QuickViewMode, label: 'Renamed entities' },
            {
              id: 'duplicates' as QuickViewMode,
              label: 'Shared registered names',
            },
          ].map((option) => {
            const active = quickView === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onQuickViewChange(option.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-800'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{option.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Company Status Filter */}
      <div className="border-t border-slate-200 pt-5">
        <p className="mb-2.5 text-xs font-semibold text-slate-600">
          Company status
        </p>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => onStatusChange('')}
            className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
              selectedStatus === ''
                ? 'bg-blue-50 font-semibold text-blue-800'
                : 'text-slate-700 hover:bg-slate-100'
            }`}
          >
            <span>All statuses</span>
            <span className="font-mono text-xs fs-tabular text-slate-500">
              {Object.values(statusCounts).reduce((a, b) => a + b, 0)}
            </span>
          </button>

          {statuses.map((status) => {
            const count = statusCounts[status] ?? 0;
            const active = selectedStatus === status;
            const colorClass = STATUS_DOT_COLOR[status] ?? 'text-slate-700';

            return (
              <button
                key={status}
                type="button"
                onClick={() => onStatusChange(active ? '' : status)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-800'
                    : count === 0
                      ? 'text-slate-400 hover:bg-slate-50'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className={`truncate ${active ? 'text-blue-800' : colorClass}`}>
                  {status}
                </span>
                <span
                  className={`font-mono text-xs fs-tabular ${
                    active ? 'text-blue-700' : 'text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* State Filter */}
      <div className="border-t border-slate-200 pt-5">
        <div className="mb-2.5 flex items-center justify-between">
          <label
            htmlFor={onCloseDrawer ? 'state-filter-mobile' : 'state-filter-desktop'}
            className="text-xs font-semibold text-slate-600"
          >
            State
          </label>
          {selectedState && (
            <button
              type="button"
              onClick={() => onStateChange('')}
              className="cursor-pointer text-xs text-blue-700 hover:underline"
            >
              Reset
            </button>
          )}
        </div>

        <select
          id={onCloseDrawer ? 'state-filter-mobile' : 'state-filter-desktop'}
          value={selectedState}
          onChange={(e) => onStateChange(e.target.value)}
          className="w-full cursor-pointer rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/15"
        >
          <option value="">All states</option>
          {states.map((state) => (
            <option key={state} value={state}>
              {state} ({stateCounts[state] ?? 0})
            </option>
          ))}
        </select>

        {/* Quick-select list for desktop scanning */}
        <div className="mt-2.5 flex max-h-64 flex-col gap-0.5 overflow-y-auto pr-0.5">
          {states.map((state) => {
            const count = stateCounts[state] ?? 0;
            const active = selectedState === state;
            return (
              <button
                key={state}
                type="button"
                onClick={() => onStateChange(active ? '' : state)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 ${
                  active
                    ? 'bg-blue-50 font-semibold text-blue-800'
                    : count === 0
                      ? 'text-slate-400 hover:bg-slate-50'
                      : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{state}</span>
                <span
                  className={`font-mono text-xs fs-tabular ${
                    active ? 'text-blue-700' : 'text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Explicit Clear All button at bottom of mobile drawer */}
      {onCloseDrawer && (
        <div className="mt-2 flex gap-2 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={onClearAll}
            disabled={!hasActiveFilters}
            className="flex-1 cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Clear all
          </button>
          <button
            type="button"
            onClick={onCloseDrawer}
            className="flex-1 cursor-pointer rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            View results
          </button>
        </div>
      )}
    </div>
  );
}
