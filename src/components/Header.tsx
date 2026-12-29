/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Download } from 'lucide-react';
import type { QuickViewMode } from '../types/company';

interface HeaderProps {
  activeView: QuickViewMode;
  onSelectView: (view: QuickViewMode) => void;
  onExportCsv: () => void;
  canExport: boolean;
  onBrandClick: () => void;
}

export function Header({
  activeView,
  onSelectView,
  onExportCsv,
  canExport,
  onBrandClick,
}: HeaderProps) {
  const navItems: Array<{ id: QuickViewMode; label: string }> = [
    { id: 'all', label: 'Company Search' },
    { id: 'renamed', label: 'Name Changes' },
    { id: 'duplicates', label: 'Duplicate Entities' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: Single-line FileSure brand wordmark */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-md py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          aria-label="FileSure home"
        >
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-[#0B192C] to-blue-800 text-xs font-bold tracking-tight text-white shadow-xs font-display"
          >
            FS
          </span>
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            FileSure
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 md:flex"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`relative cursor-pointer whitespace-nowrap shrink-0 py-5 text-sm font-medium transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
                  isActive
                    ? 'text-slate-900 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
                aria-current={isActive ? 'page' : undefined}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary export action */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!canExport}
            className="inline-flex cursor-pointer items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-5 overflow-x-auto border-t border-slate-100 px-4 md:hidden"
      >
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative cursor-pointer whitespace-nowrap shrink-0 py-2.5 text-xs font-medium transition-colors duration-150 ${
                isActive ? 'font-semibold text-blue-700' : 'text-slate-600'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-700"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
