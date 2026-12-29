/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { CompanyDetailDrawer } from './components/CompanyDetailDrawer';
import { CompanyResults } from './components/CompanyResults';
import { EmptyState } from './components/EmptyState';
import { Header } from './components/Header';
import { HeroSearch } from './components/HeroSearch';
import { LoadingState } from './components/LoadingState';
import { CsvLoadError, loadCompaniesDataset } from './services/csvLoader';
import {
  CompanySearchEngine,
  exportResultsToCsv,
} from './services/searchEngine';
import type {
  CompanyRecord,
  DatasetStats,
  QuickViewMode,
  SearchResultItem,
  SortOption,
} from './types/company';
import { MAX_QUERY_LENGTH } from './utils/normalize';

export default function App() {
  const [stats, setStats] = useState<DatasetStats | null>(null);
  const [engine, setEngine] = useState<CompanySearchEngine | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<{
    message: string;
    details?: string;
  } | null>(null);

  const [query, setQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [quickView, setQuickView] = useState<QuickViewMode>('all');
  const [sortBy, setSortBy] = useState<SortOption>('relevance');
  const [emptySubmittedNotice, setEmptySubmittedNotice] = useState(false);

  const [selectedCompany, setSelectedCompany] = useState<CompanyRecord | null>(
    null,
  );

  const loadDataset = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const dataset = await loadCompaniesDataset();
      setStats(dataset.stats);
      setEngine(new CompanySearchEngine(dataset.records));
    } catch (err) {
      if (err instanceof CsvLoadError) {
        setLoadError({ message: err.message, details: err.details });
      } else {
        setLoadError({
          message: 'An unexpected error occurred while loading the registry.',
          details: err instanceof Error ? err.message : undefined,
        });
      }
      setStats(null);
      setEngine(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDataset();
  }, [loadDataset]);

  // Execute search & cross-filtered facets via the dedicated search engine
  const outcome = useMemo(() => {
    if (!engine) return null;
    return engine.search(
      query,
      {
        state: selectedState,
        status: selectedStatus,
        quickView,
      },
      sortBy,
    );
  }, [engine, query, selectedState, selectedStatus, quickView, sortBy]);

  const sameNameSiblings = useMemo(() => {
    if (!engine || !selectedCompany) return [];
    return engine.getSameNameCompanies(selectedCompany);
  }, [engine, selectedCompany]);

  const handleQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim().length > 0 && emptySubmittedNotice) {
      setEmptySubmittedNotice(false);
    }
  };

  const handleSearchSubmit = () => {
    if (
      query.trim().length === 0 &&
      !selectedState &&
      !selectedStatus &&
      quickView === 'all'
    ) {
      setEmptySubmittedNotice(true);
      return;
    }
    setEmptySubmittedNotice(false);
    document
      .getElementById('results-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleClearQuery = () => {
    setQuery('');
    setEmptySubmittedNotice(false);
  };

  const handleTrimQuery = () => {
    setQuery((prev) => prev.trim().slice(0, MAX_QUERY_LENGTH));
  };

  const handleSelectExample = (exampleQuery: string) => {
    setQuery(exampleQuery);
    setSelectedState('');
    setSelectedStatus('');
    setQuickView('all');
    setSortBy('relevance');
    setEmptySubmittedNotice(false);
  };

  const handleClearAllFilters = () => {
    setSelectedState('');
    setSelectedStatus('');
    setQuickView('all');
  };

  const handleSelectAlternativeState = (
    nextState: string,
    keepStatus: boolean,
  ) => {
    setSelectedState(nextState);
    if (!keepStatus) {
      setSelectedStatus('');
    }
  };

  const handleHeaderViewChange = (view: QuickViewMode) => {
    setQuickView(view);
    if (view !== 'all' && emptySubmittedNotice) {
      setEmptySubmittedNotice(false);
    }
  };

  const handleBrandClick = () => {
    setQuery('');
    setSelectedState('');
    setSelectedStatus('');
    setQuickView('all');
    setSortBy('relevance');
    setEmptySubmittedNotice(false);
    setSelectedCompany(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFilterSameName = (companyName: string) => {
    setQuery(companyName);
    setSelectedState('');
    setSelectedStatus('');
    setQuickView('all');
    setSortBy('relevance');
    setEmptySubmittedNotice(false);
    document
      .getElementById('results-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectCompanyItem = (item: SearchResultItem) => {
    setSelectedCompany(item.company);
  };

  const handleExportCsv = () => {
    if (!outcome || outcome.results.length === 0) return;
    exportResultsToCsv(outcome.results, outcome.validation.trimmed);
  };

  const isTooLong = query.trim().length > MAX_QUERY_LENGTH;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        activeView={quickView}
        onSelectView={handleHeaderViewChange}
        onExportCsv={handleExportCsv}
        canExport={Boolean(outcome && outcome.results.length > 0)}
        onBrandClick={handleBrandClick}
      />

      <main className="flex-1">
        <HeroSearch
          query={query}
          onQueryChange={handleQueryChange}
          onClearQuery={handleClearQuery}
          onSearchSubmit={handleSearchSubmit}
          onSelectExample={handleSelectExample}
          stats={stats}
          selectedState={selectedState}
          selectedStatus={selectedStatus}
          stateCounts={outcome?.stateCounts ?? {}}
          statusCounts={outcome?.statusCounts ?? {}}
          onStateChange={setSelectedState}
          onStatusChange={setSelectedStatus}
          onClearAllFilters={handleClearAllFilters}
          isLoading={isLoading}
          isTooLong={isTooLong}
        />

        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {isLoading ? (
            <LoadingState />
          ) : loadError ? (
            <EmptyState
              variant="csv_error"
              message={loadError.message}
              details={loadError.details}
              onRetry={() => void loadDataset()}
            />
          ) : (
            outcome && (
              <section aria-label="Search results" className="min-w-0">
                <CompanyResults
                  outcome={outcome}
                  rawQuery={query}
                  emptySubmittedNotice={emptySubmittedNotice}
                  selectedState={selectedState}
                  selectedStatus={selectedStatus}
                  quickView={quickView}
                  sortBy={sortBy}
                  onSortChange={setSortBy}
                  onQuickViewChange={setQuickView}
                  onClearState={() => setSelectedState('')}
                  onClearStatus={() => setSelectedStatus('')}
                  onClearQuickView={() => setQuickView('all')}
                  onClearAllFilters={handleClearAllFilters}
                  onSelectAlternativeState={handleSelectAlternativeState}
                  onClearQuery={handleClearQuery}
                  onTrimQuery={handleTrimQuery}
                  onSelectExample={handleSelectExample}
                  onSelectCompany={handleSelectCompanyItem}
                  onFilterSameName={handleFilterSameName}
                />
              </section>
            )
          )}
        </div>
      </main>

      {/* Company Detail Slide-Over Drawer */}
      <CompanyDetailDrawer
        company={selectedCompany}
        sameNameSiblings={sameNameSiblings}
        onClose={() => setSelectedCompany(null)}
        onSelectCompany={setSelectedCompany}
      />

      {/* Quiet institutional footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-display font-semibold text-slate-800">
              FileSure
            </span>
            <span aria-hidden="true">·</span>
            <span>Indian Corporate Intelligence</span>
            <span aria-hidden="true">·</span>
            <span>Open public access</span>
          </div>
          <p className="fs-tabular">
            {stats
              ? `Indexed from ${stats.totalCompanies.toLocaleString('en-IN')} unique CIN records`
              : 'Company registry search'}
          </p>
        </div>
      </footer>
    </div>
  );
}
