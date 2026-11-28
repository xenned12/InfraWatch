import { AppErrorBoundary } from '../../shared/components/AppErrorBoundary';
import { useSystemBanner } from '../../shared/hooks/useSystemBanner';
import { TicketUpdates } from '../../shared/types';
import { AdminOperationsDashboard } from './components/AdminOperationsDashboard';
import { OfficeAuthScreen } from './components/OfficeAuthScreen';
import { OfficeHeader } from './components/OfficeHeader';
import { useOfficeAuth } from './hooks/useOfficeAuth';
import { useOfficeComplaints } from './hooks/useOfficeComplaints';

function OfficeAppInner() {
  const {
    isConfigured,
    accessState,
    authUser,
    officer,
    isAuthenticated,
    isLoading: authLoading,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    initializeAdminProfile,
    logout
  } = useOfficeAuth();

  const {
    complaints,
    isLoading: complaintsLoading,
    refreshComplaints,
    updateComplaint
  } = useOfficeComplaints(isAuthenticated ? officer : null);

  const { banner, triggerBanner, dismissBanner } = useSystemBanner();

  const handleUpdateTicket = async (ticketId: string, updates: TicketUpdates) => {
    try {
      const updated = await updateComplaint(ticketId, updates);
      triggerBanner('success', `Updated ticket ${updated.id} status to "${updated.status}".`);
    } catch (err) {
      triggerBanner(
        'warning',
        err instanceof Error ? err.message : `Failed to update ticket ${ticketId}.`
      );
    }
  };

  const handleLogout = async () => {
    await logout();
    triggerBanner('info', 'Signed out of DPWH Office Monitor Console.');
  };

  if (!isAuthenticated || !officer) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans flex flex-col">
        <OfficeHeader
          isAuthenticated={false}
          title="DPWH Office Monitor"
          banner={banner}
          onDismissBanner={dismissBanner}
        />

        <main className="flex-1 flex flex-col">
          <OfficeAuthScreen
            isConfigured={isConfigured}
            accessState={accessState}
            authUser={authUser}
            isLoading={authLoading}
            onSignInWithEmail={async (email, password) => {
              await signInWithEmail(email, password);
            }}
            onSignUpWithEmail={async (email, password) => signUpWithEmail(email, password)}
            onSignInWithGoogle={async () => {
              await signInWithGoogle();
            }}
            onInitializeAdmin={async (payload) => {
              const profile = await initializeAdminProfile(payload);
              triggerBanner(
                'success',
                `Office Monitor initialized and signed in as ${profile.fullName}.`
              );
            }}
            onLogout={handleLogout}
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans flex flex-col">
      <AdminOperationsDashboard
        officer={officer}
        complaints={complaints}
        isLoading={complaintsLoading}
        banner={banner}
        onDismissBanner={dismissBanner}
        onRefresh={() => void refreshComplaints()}
        onUpdateTicket={(id, updates) => void handleUpdateTicket(id, updates)}
        onLogout={() => void handleLogout()}
      />
    </div>
  );
}

export function OfficeApp() {
  return (
    <AppErrorBoundary>
      <OfficeAppInner />
    </AppErrorBoundary>
  );
}
