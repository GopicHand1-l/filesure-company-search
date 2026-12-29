/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export function LoadingState() {
  return (
    <div aria-busy="true" aria-label="Loading company registry">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="h-6 w-48 animate-pulse rounded bg-slate-200" />
        <div className="flex gap-2">
          <div className="h-8 w-44 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-8 w-36 animate-pulse rounded-lg bg-slate-200" />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="h-4 w-44 animate-pulse rounded bg-slate-200" />
              <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-slate-100" />
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3.5">
              <div className="space-y-1.5">
                <div className="h-3 w-10 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3 w-16 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-20 animate-pulse rounded bg-slate-200" />
              </div>
              <div className="ml-auto space-y-1.5 text-right">
                <div className="ml-auto h-3 w-16 animate-pulse rounded bg-slate-100" />
                <div className="ml-auto h-4 w-16 animate-pulse rounded bg-slate-200" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
