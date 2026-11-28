import { CheckCircle2, Info, X } from 'lucide-react';
import { CitizenTab, SystemBannerMessage } from '../../../shared/types';
import { CitizenBrandMark } from './CitizenBrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface CitizenHeaderProps {
  isAuthenticated: boolean;
  activeTab: CitizenTab;
  isOnline: boolean;
  offlineQueueCount: number;
  canPromptInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
  banner: SystemBannerMessage | null;
  onDismissBanner: () => void;
}

const TAB_TITLES: Record<CitizenTab, string> = {
  report: 'Infra-Watch',
  tickets: 'My Reports',
  account: 'Account'
};

export function CitizenHeader({
  isAuthenticated,
  activeTab,
  isOnline,
  offlineQueueCount,
  canPromptInstall,
  isInstalled,
  isIOS,
  isInIframe,
  onPromptInstall,
  banner,
  onDismissBanner
}: CitizenHeaderProps) {
  const mobileTitle = isAuthenticated ? TAB_TITLES[activeTab] : 'Infra-Watch';

  return (
    <>
      {/* Mobile / Tablet Compact Sticky App Bar (< lg) */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 pt-safe">
        <div className="h-14 px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <CitizenBrandMark size="sm" />
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight text-[#0F294A] truncate">
                {mobileTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton
              canPromptInstall={canPromptInstall}
              isInstalled={isInstalled}
              isIOS={isIOS}
              isInIframe={isInIframe}
              onPromptInstall={onPromptInstall}
              variant="compact"
            />
            <div
              className="flex items-center gap-1.5 text-xs font-medium"
              aria-live="polite"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isOnline ? 'bg-emerald-500' : 'bg-amber-500'
                }`}
              />
              <span className={isOnline ? 'text-slate-600' : 'text-amber-700 font-semibold'}>
                {isOnline
                  ? 'Online'
                  : offlineQueueCount > 0
                    ? `Offline · ${offlineQueueCount}`
                    : 'Offline'}
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Subtle Toast / System Notification Banner */}
      {banner && (
        <div
          role="status"
          className={`sticky top-14 lg:top-0 z-30 border-b px-4 sm:px-6 py-2.5 text-xs sm:text-sm ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
              : 'bg-amber-50 border-amber-200 text-amber-950'
          }`}
        >
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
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
