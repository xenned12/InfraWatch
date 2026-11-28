import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Monitor,
  PlusSquare,
  Share,
  Smartphone,
  X
} from 'lucide-react';

interface PWAInstallButtonProps {
  canPromptInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
  variant?: 'sidebar' | 'compact' | 'card';
  label?: string;
}

export function PWAInstallButton({
  canPromptInstall,
  isInstalled,
  isIOS,
  isInIframe,
  onPromptInstall,
  variant = 'compact',
  label
}: PWAInstallButtonProps) {
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    if (variant === 'card') {
      return (
        <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-700">
          <Check className="w-4 h-4 shrink-0" />
          <span>Installed as standalone app</span>
        </div>
      );
    }
    return null;
  }

  const handleClick = async () => {
    if (canPromptInstall) {
      const outcome = await onPromptInstall();
      if (outcome === 'manual') {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const citizenUrl = (() => {
    if (typeof window === 'undefined') return '/citizen';
    const host = window.location.hostname.toLowerCase();
    const configuredCitizenDomain = (
      (import.meta.env.VITE_CITIZEN_DOMAIN as string | undefined) || ''
    )
      .trim()
      .toLowerCase();
    const isDedicatedCitizenDomain =
      (configuredCitizenDomain && host === configuredCitizenDomain) ||
      host.startsWith('citizen.') ||
      host.startsWith('report.');
    return isDedicatedCitizenDomain
      ? `${window.location.origin}/`
      : `${window.location.origin}/citizen`;
  })();

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(citizenUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const buttonNode =
    variant === 'sidebar' ? (
      <button
        type="button"
        onClick={() => void handleClick()}
        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-[#0F294A] text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{label || 'Install Desktop App'}</span>
      </button>
    ) : variant === 'card' ? (
      <button
        type="button"
        onClick={() => void handleClick()}
        className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{label || 'Install Infra-Watch App'}</span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => void handleClick()}
        className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F294A] text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{label || 'Install App'}</span>
      </button>
    );

  return (
    <>
      {buttonNode}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile drag handle */}
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="pwa-install-guide-title"
                  className="text-base font-bold text-[#0F294A]"
                >
                  Install Infra-Watch App
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Launch directly from your home screen or desktop with offline reporting support.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0 mt-0.5">
                    <Share className="w-4 h-4" />
                  </span>
                  <span>
                    Tap the <strong>Share</strong> icon in Safari&apos;s bottom toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0 mt-0.5">
                    <PlusSquare className="w-4 h-4" />
                  </span>
                  <span>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-4 h-4" />
                  </span>
                  <span>
                    Tap <strong>Add</strong> in the top-right corner to install Infra-Watch.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-slate-700">
                {isInIframe && (
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                      <Monitor className="w-4 h-4" />
                    </span>
                    <span>
                      Open the Citizen Portal in its own browser tab first so your browser can show
                      the native install prompt.
                    </span>
                  </li>
                )}
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0 mt-0.5">
                    <Smartphone className="w-4 h-4" />
                  </span>
                  <span>
                    On <strong>Android Chrome / Edge</strong>, open the browser menu (⋮) and tap{' '}
                    <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-7 h-7 rounded-lg bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0 mt-0.5">
                    <Download className="w-4 h-4" />
                  </span>
                  <span>
                    On <strong>Desktop Chrome / Edge</strong>, click the install icon in the address
                    bar to install Infra-Watch as a standalone app.
                  </span>
                </li>
              </ol>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F294A] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-600" />
                    <span>App URL Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copy App Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="min-h-[44px] px-5 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
