import { CheckCircle2, Info, RefreshCw, SlidersHorizontal, X } from 'lucide-react';
import { SystemBannerMessage } from '../../../shared/types';
import { OfficeBrandMark } from './OfficeBrandMark';

interface OfficeHeaderProps {
  isAuthenticated: boolean;
  title?: string;
  isLoading?: boolean;
  showFiltersToggle?: boolean;
  filtersOpen?: boolean;
  onToggleFilters?: () => void;
  onRefresh?: () => void;
  banner: SystemBannerMessage | null;
  onDismissBanner: () => void;
}

export function OfficeHeader({
  isAuthenticated,
  title = 'Office Monitor',
  isLoading = false,
  showFiltersToggle = false,
  filtersOpen = false,
  onToggleFilters,
  onRefresh,
  banner,
  onDismissBanner
}: OfficeHeaderProps) {
  return (
    <>
      {/* Mobile / Tablet Compact Sticky App Bar (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 pt-safe">
        <div className="h-14 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <OfficeBrandMark size="sm" />
            <h1 className="text-base font-bold tracking-tight text-[#0F294A] truncate">{title}</h1>
          </div>

          {isAuthenticated && (
            <div className="flex items-center gap-1.5 shrink-0">
              {showFiltersToggle && onToggleFilters && (
                <button
                  type="button"
                  onClick={onToggleFilters}
                  className={`min-w-[40px] min-h-[40px] rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                    filtersOpen
                      ? 'bg-[#0F294A] border-[#0F294A] text-white'
                      : 'bg-slate-50 border-slate-200 text-[#0F294A] hover:bg-slate-100'
                  }`}
                  aria-label="Toggle jurisdiction filters"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              )}

              {onRefresh && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isLoading}
                  className="min-w-[40px] min-h-[40px] rounded-xl bg-white hover:bg-slate-100 text-[#0F294A] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                  aria-label="Sync reports"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Dismissible Notification Banner */}
      {banner && (
        <div
          role="status"
          className={`sticky top-14 lg:top-0 z-30 border-b px-4 sm:px-6 py-2.5 text-xs sm:text-sm ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {banner.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              ) : (
                <Info className="w-4 h-4 shrink-0 text-amber-600" />
              )}
              <span className="font-medium truncate">{banner.message}</span>
            </div>
            <button
              type="button"
              onClick={onDismissBanner}
              className="min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center hover:bg-black/5 shrink-0 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
