import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, FileText, LogOut, User } from 'lucide-react';
import { AppErrorBoundary } from '../../shared/components/AppErrorBoundary';
import { useSystemBanner } from '../../shared/hooks/useSystemBanner';
import { CitizenTab, ComplaintTicket } from '../../shared/types';
import { CitizenAccountPanel } from './components/CitizenAccountPanel';
import { CitizenAuthScreen } from './components/CitizenAuthScreen';
import { CitizenBottomNav } from './components/CitizenBottomNav';
import { CitizenBrandMark } from './components/CitizenBrandMark';
import { CitizenHeader } from './components/CitizenHeader';
import { CitizenIncidentReporter } from './components/CitizenIncidentReporter';
import { CitizenTicketTracker } from './components/CitizenTicketTracker';
import { PWAInstallButton } from './components/PWAInstallButton';
import { useCitizenAuth } from './hooks/useCitizenAuth';
import { useCitizenTickets } from './hooks/useCitizenTickets';
import { useNetworkStatus } from './hooks/useNetworkStatus';
import { usePWAInstall } from './hooks/usePWAInstall';

const DESKTOP_HEADINGS: Record<CitizenTab, { title: string; subtitle: string }> = {
  report: {
    title: 'Report Infrastructure Incident',
    subtitle:
      'Capture geo-tagged evidence for automatic real-time routing to the nearest DPWH District Office.'
  },
  tickets: {
    title: 'My Reports',
    subtitle: 'Track live verification, crew dispatch, and official DPWH office updates.'
  },
  account: {
    title: 'Account & App Sync',
    subtitle: 'Manage your verified complainant profile, offline queue, and installed PWA.'
  }
};

function CitizenAppInner() {
  const {
    isConfigured,
    authReady,
    authUser,
    citizen,
    rawSelfieRef,
    isAuthenticated,
    isLoading: authLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    completeKycProfile,
    logout
  } = useCitizenAuth();

  const { tickets, isLoading: ticketsLoading, refreshTickets, submitTicket } = useCitizenTickets(
    authUser?.id ?? null,
    Boolean(citizen),
    rawSelfieRef
  );

  const { banner, triggerBanner, dismissBanner } = useSystemBanner();
  const isOnline = useNetworkStatus();
  const { canPromptInstall, isInstalled, isIOS, isInIframe, promptInstall } = usePWAInstall();

  const [citizenTab, setCitizenTab] = useState<CitizenTab>('report');
  const [offlineQueue, setOfflineQueue] = useState<ComplaintTicket[]>([]);

  const handleSubmitOnline = useCallback(
    async (ticket: ComplaintTicket) => {
      const saved = await submitTicket(ticket);
      triggerBanner('success', `Ticket ${saved.id} transmitted to ${saved.districtName}.`);
      return saved;
    },
    [submitTicket, triggerBanner]
  );

  // Automatically flush offline queue when real browser connectivity returns
  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && isAuthenticated) {
      const pending = [...offlineQueue];
      setOfflineQueue([]);
      pending.forEach((queuedTicket) => {
        void handleSubmitOnline({
          ...queuedTicket,
          queuedOffline: false,
          remarks: 'Synced automatically from PWA offline queue.'
        });
      });
    }
  }, [isOnline, offlineQueue, isAuthenticated, handleSubmitOnline]);

  const handleLogout = async () => {
    setOfflineQueue([]);
    setCitizenTab('report');
    await logout();
    triggerBanner('info', 'Signed out of Citizen Field Reporter.');
  };

  const navItems: Array<{
    id: CitizenTab;
    label: string;
    icon: typeof AlertCircle;
    count?: number;
  }> = [
    { id: 'report', label: 'Report Incident', icon: AlertCircle },
    {
      id: 'tickets',
      label: 'My Reports',
      icon: FileText,
      count: tickets.length + offlineQueue.length
    },
    { id: 'account', label: 'Account', icon: User }
  ];

  // Unauthenticated or Pending One-Time KYC View
  if (!isAuthenticated || !citizen || !authUser) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
        <CitizenHeader
          isAuthenticated={false}
          activeTab="report"
          isOnline={isOnline}
          offlineQueueCount={offlineQueue.length}
          canPromptInstall={canPromptInstall}
          isInstalled={isInstalled}
          isIOS={isIOS}
          isInIframe={isInIframe}
          onPromptInstall={promptInstall}
          banner={banner}
          onDismissBanner={dismissBanner}
        />

        <main className="flex-1">
          <CitizenAuthScreen
            isConfigured={isConfigured}
            authReady={authReady}
            authUser={authUser}
            isLoading={authLoading}
            canPromptInstall={canPromptInstall}
            isInstalled={isInstalled}
            isIOS={isIOS}
            isInIframe={isInIframe}
            onPromptInstall={promptInstall}
            onSignInWithEmail={signInWithEmail}
            onSignUpWithEmail={signUpWithEmail}
            onSignInWithGoogle={signInWithGoogle}
            onCompleteKyc={async (payload) => {
              const profile = await completeKycProfile(payload);
              triggerBanner('success', `KYC account verified for ${profile.fullName}.`);
            }}
            onLogout={handleLogout}
          />
        </main>
      </div>
    );
  }

  const activeHeading = DESKTOP_HEADINGS[citizenTab];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col lg:flex-row">
      {/* DESKTOP LEFT NAVIGATION SIDEBAR (>= lg) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        {/* Brand Header */}
        <div className="px-5 py-6 flex items-center gap-3">
          <CitizenBrandMark size="md" />
          <div className="min-w-0">
            <div className="text-base font-extrabold tracking-tight text-[#0F294A] leading-tight">
              DPWH
            </div>
            <div className="text-sm font-medium text-slate-600 leading-tight">Infra-Watch</div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Desktop navigation" className="px-3 flex-1 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = citizenTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCitizenTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0F294A] text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-[#0F294A]'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-white/80' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Bottom Rail: PWA Install + Signed-In Citizen */}
        <div className="p-4 border-t border-slate-100 space-y-3">
          <PWAInstallButton
            canPromptInstall={canPromptInstall}
            isInstalled={isInstalled}
            isIOS={isIOS}
            isInIframe={isInIframe}
            onPromptInstall={promptInstall}
            variant="sidebar"
            label="Install Desktop App"
          />

          <div className="flex items-center justify-between gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setCitizenTab('account')}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-left rounded-xl p-1.5 -ml-1.5 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <img
                src={citizen.selfieUrl}
                alt={citizen.fullName}
                className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <div className="text-[11px] text-slate-400 leading-tight">Signed in</div>
                <div className="text-xs font-bold text-[#0F294A] truncate">{citizen.fullName}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
              title="Log Out"
              aria-label="Log Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT VIEWPORT */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile App Header + Notification Banner */}
        <CitizenHeader
          isAuthenticated={true}
          activeTab={citizenTab}
          isOnline={isOnline}
          offlineQueueCount={offlineQueue.length}
          canPromptInstall={canPromptInstall}
          isInstalled={isInstalled}
          isIOS={isIOS}
          isInIframe={isInIframe}
          onPromptInstall={promptInstall}
          banner={banner}
          onDismissBanner={dismissBanner}
        />

        {/* Desktop Page Header Bar (>= lg) */}
        <div className="hidden lg:flex items-center justify-between gap-4 px-8 pt-7 pb-4 max-w-6xl w-full mx-auto">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F294A]">
              {activeHeading.title}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">{activeHeading.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 text-sm font-medium shrink-0">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isOnline ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />
            <span className={isOnline ? 'text-emerald-700' : 'text-amber-700'}>
              {isOnline
                ? 'Live Cloud Sync Ready'
                : `Offline Mode · ${offlineQueue.length} Queued`}
            </span>
          </div>
        </div>

        {/* Active View Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-5 lg:py-4 pb-24 lg:pb-10">
          {citizenTab === 'report' ? (
            <CitizenIncidentReporter
              citizen={citizen}
              isOffline={!isOnline}
              onQueueOffline={(ticket) => {
                setOfflineQueue((prev) => [ticket, ...prev]);
                triggerBanner('info', `Ticket ${ticket.id} saved to offline queue.`);
              }}
              onSubmitOnline={handleSubmitOnline}
              onViewTickets={() => setCitizenTab('tickets')}
            />
          ) : citizenTab === 'tickets' ? (
            <CitizenTicketTracker
              complaints={tickets}
              offlineQueue={offlineQueue}
              isLoading={ticketsLoading}
              onRefresh={() => void refreshTickets()}
              onNewReport={() => setCitizenTab('report')}
            />
          ) : (
            <CitizenAccountPanel
              citizen={citizen}
              isOnline={isOnline}
              ticketCount={tickets.length}
              offlineQueueCount={offlineQueue.length}
              canPromptInstall={canPromptInstall}
              isInstalled={isInstalled}
              isIOS={isIOS}
              isInIframe={isInIframe}
              onPromptInstall={promptInstall}
              onLogout={() => void handleLogout()}
            />
          )}
        </main>
      </div>

      {/* MOBILE NATIVE-STYLE FIXED BOTTOM NAVIGATION BAR (< lg) */}
      <CitizenBottomNav
        activeTab={citizenTab}
        onSelectTab={setCitizenTab}
        ticketCount={tickets.length}
        offlineQueueCount={offlineQueue.length}
      />
    </div>
  );
}

export function CitizenApp() {
  return (
    <AppErrorBoundary>
      <CitizenAppInner />
    </AppErrorBoundary>
  );
}
