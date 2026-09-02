import React from 'react';
import type { DirectoryPage } from '../utils/profileApi';

interface DirectoryPaginationProps {
  page: DirectoryPage;
  visibleCount: number;
  loading: boolean;
  error: string | null;
  isArabic: boolean;
  ariaLabel: string;
  onChange: (offset: number) => void;
}

export const DirectoryPagination = React.memo(function DirectoryPagination({
  page,
  visibleCount,
  loading,
  error,
  isArabic,
  ariaLabel,
  onChange,
}: DirectoryPaginationProps) {
  const current = Math.floor(page.offset / page.limit) + 1;
  const pages = Math.max(1, Math.ceil(page.total / page.limit));

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#073D55]/15 bg-white p-3 shadow-2xs">
      <div className="min-w-0" aria-live="polite">
        <p className="text-xs font-bold text-[#073D55]">
          {isArabic
            ? `عرض ${visibleCount} من أصل ${page.total} سجل مطابق`
            : `Showing ${visibleCount} of ${page.total} matching records`}
        </p>
        {error && <p role="alert" className="mt-1 text-[11px] font-bold text-rose-700">{error}</p>}
        {loading && <p role="status" className="mt-1 text-[11px] font-bold text-[#3AA5AF]">{isArabic ? 'جارٍ التحميل…' : 'Loading…'}</p>}
      </div>

      {page.total > page.limit && (
        <nav aria-label={ariaLabel} className="flex items-center gap-2">
          <button
            type="button"
            disabled={page.offset === 0 || loading}
            onClick={() => onChange(Math.max(0, page.offset - page.limit))}
            className="min-h-11 rounded-lg border border-[#073D55]/20 px-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isArabic ? 'السابق' : 'Previous'}
          </button>
          <span className="min-w-12 text-center text-[11px] font-bold text-[#778C8E]" aria-current="page">
            {current}/{pages}
          </span>
          <button
            type="button"
            disabled={page.nextOffset === null || loading}
            onClick={() => onChange(page.nextOffset ?? page.offset)}
            className="min-h-11 rounded-lg bg-[#073D55] px-3 text-xs font-bold text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isArabic ? 'التالي' : 'Next'}
          </button>
        </nav>
      )}
    </div>
  );
});
