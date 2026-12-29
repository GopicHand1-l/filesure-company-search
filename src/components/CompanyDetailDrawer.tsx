/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Check, Copy, History, X } from 'lucide-react';
import type { CompanyRecord } from '../types/company';
import {
  decodeCin,
  formatIncorporationDate,
  formatInrCompact,
  formatInrExact,
} from '../utils/normalize';

interface CompanyDetailDrawerProps {
  company: CompanyRecord | null;
  sameNameSiblings: CompanyRecord[];
  onClose: () => void;
  onSelectCompany: (company: CompanyRecord) => void;
}

const STATUS_STYLE: Record<string, string> = {
  Active: 'text-emerald-700',
  Amalgamated: 'text-blue-700',
  'Under Liquidation': 'text-amber-700',
  'Strike Off': 'text-red-700',
};

export function CompanyDetailDrawer({
  company,
  sameNameSiblings,
  onClose,
  onSelectCompany,
}: CompanyDetailDrawerProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!company) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [company, onClose]);

  useEffect(() => {
    setCopied(false);
  }, [company?.companyNumber]);

  if (!company) return null;

  const decoded = decodeCin(company.companyNumber);
  const statusColor = STATUS_STYLE[company.status] ?? 'text-slate-700';

  const handleCopy = () => {
    if (navigator.clipboard) {
      void navigator.clipboard.writeText(company.companyNumber);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="company-drawer-title"
    >
      <aside
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span className={`text-xs font-semibold ${statusColor}`}>
                {company.status}
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-xs text-slate-600">{company.state}</span>
            </div>
            <h2
              id="company-drawer-title"
              className="mt-1.5 font-display text-xl font-bold leading-snug text-slate-900"
            >
              {company.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Close company details"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-7 px-6 py-6">
          {/* CIN block */}
          <div>
            <p className="text-xs font-semibold text-slate-500">
              Corporate Identification Number (CIN)
            </p>
            <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
              <span className="font-mono text-sm font-semibold tracking-wide text-slate-900 sm:text-base fs-tabular">
                {company.companyNumber}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                {copied ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-emerald-700"
                      aria-hidden="true"
                    />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Previous name */}
          {company.oldName && (
            <div className="border-t border-slate-100 pt-5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous registered name</span>
              </p>
              <p className="mt-1.5 text-sm font-medium text-slate-900">
                {company.oldName}
              </p>
            </div>
          )}

          {/* Core registry record fields */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Registry summary
            </h3>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-slate-500">State / Jurisdiction</dt>
                <dd className="text-right font-medium text-slate-900">
                  {company.state}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Date of incorporation</dt>
                <dd className="text-right font-mono font-medium text-slate-900 fs-tabular">
                  {formatIncorporationDate(company.incorporated)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Company status</dt>
                <dd className={`text-right font-semibold ${statusColor}`}>
                  {company.status}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-slate-500">Paid-up capital</dt>
                <dd className="text-right">
                  <div className="font-mono font-semibold text-slate-900 fs-tabular">
                    {formatInrExact(company.paidUpCapitalInr)}
                  </div>
                  <div className="font-mono text-xs text-slate-500 fs-tabular">
                    {formatInrCompact(company.paidUpCapitalInr)}
                  </div>
                </dd>
              </div>
            </dl>
          </div>

          {/* Deterministic CIN structure breakdown */}
          {decoded && (
            <div className="border-t border-slate-100 pt-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                CIN structure breakdown
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3.5 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Listing status</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {decoded.listingStatus}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Entity class</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {decoded.ownershipType}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Industry code</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 fs-tabular">
                    {decoded.industryCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">State code</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 fs-tabular">
                    {decoded.stateCode}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Incorporation year</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 fs-tabular">
                    {decoded.incorporationYear}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Registration no.</dt>
                  <dd className="mt-0.5 font-mono font-medium text-slate-900 fs-tabular">
                    {decoded.registrationNumber}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          {/* Other distinct companies sharing the exact same registered name */}
          {sameNameSiblings.length > 0 && (
            <div className="border-t border-slate-100 pt-5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Other entities with this exact name ({sameNameSiblings.length})
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Records are keyed strictly by CIN and are never merged.
              </p>
              <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                {sameNameSiblings.map((sibling) => (
                  <button
                    key={sibling.companyNumber}
                    type="button"
                    onClick={() => onSelectCompany(sibling)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-slate-900 fs-tabular">
                        {sibling.companyNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {sibling.state} ·{' '}
                        {formatIncorporationDate(sibling.incorporated)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        STATUS_STYLE[sibling.status] ?? 'text-slate-700'
                      }`}
                    >
                      {sibling.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
