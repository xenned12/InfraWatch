import React, { useEffect, useMemo, useState } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import {
  ArrowRight,
  Building2,
  Database,
  Lock,
  LogOut,
  Mail,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Truck,
  User
} from 'lucide-react';
import { DPWH_DISTRICTS } from '../../../shared/catalog/districts';
import { DPWH_REGIONS } from '../../../shared/catalog/regions';
import {
  OfficeAccessState,
  OfficeAdminSetupPayload,
  OfficeEmailSignUpResult
} from '../hooks/useOfficeAuth';
import { OfficeBrandMark } from './OfficeBrandMark';

interface OfficeAuthScreenProps {
  isConfigured: boolean;
  accessState: OfficeAccessState;
  authUser: SupabaseUser | null;
  isLoading: boolean;
  onSignInWithEmail: (email: string, password: string) => Promise<unknown>;
  onSignUpWithEmail: (email: string, password: string) => Promise<OfficeEmailSignUpResult>;
  onSignInWithGoogle: () => Promise<void>;
  onInitializeAdmin: (payload: OfficeAdminSetupPayload) => Promise<unknown>;
  onLogout: () => Promise<void>;
}

function GoogleIcon() {
  return (
    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29a7.21 7.21 0 0 1 0-4.58V6.62H1.28a12 12 0 0 0 0 10.76l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.09c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

function getMetadataFullName(user: SupabaseUser | null): string {
  const meta = user?.user_metadata as Record<string, unknown> | undefined;
  const candidate = meta?.full_name || meta?.name;
  return typeof candidate === 'string' ? candidate.trim() : '';
}

export function OfficeAuthScreen({
  isConfigured,
  accessState,
  authUser,
  isLoading,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignInWithGoogle,
  onInitializeAdmin,
  onLogout
}: OfficeAuthScreenProps) {
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [infoNotice, setInfoNotice] = useState('');

  const [fullName, setFullName] = useState(getMetadataFullName(authUser));
  const [regionScope, setRegionScope] = useState('ALL');
  const [districtScope, setDistrictScope] = useState('ALL');
  const [error, setError] = useState('');

  useEffect(() => {
    const metaName = getMetadataFullName(authUser);
    if (metaName && !fullName) {
      setFullName(metaName);
    }
  }, [authUser, fullName]);

  const districtsInRegion = useMemo(() => {
    if (regionScope === 'ALL') return [];
    return DPWH_DISTRICTS.filter((d) => d.regionId === regionScope);
  }, [regionScope]);

  const handleRegionChange = (nextRegion: string) => {
    setRegionScope(nextRegion);
    setDistrictScope('ALL');
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoNotice('');

    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid officer email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      if (authMode === 'signin') {
        await onSignInWithEmail(email, password);
      } else {
        const result = await onSignUpWithEmail(email, password);
        if (result.needsEmailConfirmation) {
          setInfoNotice(
            'Verification email sent. Confirm your email address first, then sign in to configure your officer console.'
          );
          setAuthMode('signin');
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate with Supabase.');
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setInfoNotice('');
    try {
      await onSignInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    }
  };

  const handleAdminSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < 3) {
      setError('Enter the Lead Monitoring Officer full name (minimum 3 characters).');
      return;
    }

    try {
      await onInitializeAdmin({
        fullName: fullName.trim(),
        regionScope,
        districtScope
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save officer profile.');
    }
  };

  if (accessState === 'loading') {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] lg:min-h-screen flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-5 text-xs font-mono text-slate-500">
          Verifying DPWH Office Monitor credentials...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] lg:min-h-screen flex items-center justify-center px-4 py-6 sm:py-10 lg:px-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Desktop Civic Overview Column */}
        <div className="hidden lg:flex lg:col-span-6 flex-col space-y-7">
          <div className="flex items-center gap-3">
            <OfficeBrandMark size="lg" />
            <div>
              <div className="text-lg font-extrabold tracking-tight text-[#0F294A] leading-tight">
                DPWH Office Monitor
              </div>
              <div className="text-xs font-medium text-slate-500">
                Internal Operations &amp; Dispatch Console
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#0F294A] leading-[1.15]">
              Nationwide Infrastructure Triage &amp; Dispatch Console
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
              Central, Regional, and District Engineering Offices verify geo-tagged citizen reports
              synced live via Supabase Realtime, inspect private photographic evidence, and
              coordinate maintenance crew dispatch in real time.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 pt-3 border-t border-slate-200">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-[#0F294A] leading-snug">
                Real-Time GIS Incident Map
              </div>
            </div>
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center">
                <Truck className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-[#0F294A] leading-snug">
                Jurisdiction-Scoped Dispatch
              </div>
            </div>
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-[#0F294A] leading-snug">
                Evidence &amp; KYC Verification
              </div>
            </div>
          </div>
        </div>

        {/* Right Action Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          {!isConfigured ? (
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-[#D97706] flex items-center justify-center">
                <Database className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D97706]">
                  Backend Configuration Pending
                </div>
                <h2 className="text-xl font-extrabold text-[#0F294A]">
                  Connect Your Supabase Project
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Add <code className="font-mono text-[#0F294A]">VITE_SUPABASE_URL</code> and{' '}
                  <code className="font-mono text-[#0F294A]">VITE_SUPABASE_ANON_KEY</code> in your
                  Vercel Project Environment Variables and run{' '}
                  <code className="font-mono text-[#0F294A]">supabase/schema.sql</code> to activate
                  officer authentication and live dispatch sync.
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-600 leading-relaxed">
                See <span className="font-mono font-semibold text-[#0F294A]">SUPABASE_VERCEL_DEPLOY.md</span>{' '}
                for the step-by-step two-domain deployment guide.
              </div>
            </div>
          ) : (
            <>
              {accessState === 'unauthenticated' && (
                <>
                  <div className="space-y-1.5">
                    <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D97706]">
                      Restricted DPWH Operations
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight text-[#0F294A]">
                      {authMode === 'signin' ? 'Officer Sign In' : 'Create Officer Account'}
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                      Authenticate with your authorized DPWH account to access real-time citizen
                      complaints, GIS triage, and crew dispatch controls.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signin');
                        setError('');
                      }}
                      className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        authMode === 'signin'
                          ? 'bg-white text-[#0F294A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F294A]'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signup');
                        setError('');
                      }}
                      className={`h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        authMode === 'signup'
                          ? 'bg-white text-[#0F294A] shadow-xs'
                          : 'text-slate-600 hover:text-[#0F294A]'
                      }`}
                    >
                      Register
                    </button>
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                      {error}
                    </div>
                  )}

                  {infoNotice && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                      {infoNotice}
                    </div>
                  )}

                  <form onSubmit={handleEmailAuthSubmit} className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Officer Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="officer@dpwh.gov.ph"
                          className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Password
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="password"
                          required
                          minLength={6}
                          autoComplete={authMode === 'signin' ? 'current-password' : 'new-password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-11 rounded-xl bg-[#0F294A] hover:bg-[#173863] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <span>
                        {isLoading
                          ? 'Verifying account...'
                          : authMode === 'signin'
                            ? 'Sign In to Console'
                            : 'Create Account'}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  <div className="relative flex items-center py-0.5">
                    <div className="flex-1 border-t border-slate-200" />
                    <span className="px-3 text-[11px] font-mono uppercase tracking-wider text-slate-400">
                      or
                    </span>
                    <div className="flex-1 border-t border-slate-200" />
                  </div>

                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() => void handleGoogleLogin()}
                    className="w-full h-11 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F294A] font-semibold text-sm flex items-center justify-center gap-3 shadow-xs transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </button>

                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5 text-xs text-slate-600 leading-relaxed">
                    Protected by Supabase Auth and PostgreSQL Row-Level Security. Only authorized
                    DPWH officers can view complainant KYC dossiers or dispatch tickets.
                  </div>
                </>
              )}

              {accessState === 'setup_admin' && authUser && (
                <form onSubmit={handleAdminSetupSubmit} className="space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D97706]">
                        First-Run Console Setup
                      </div>
                      <h2 className="text-2xl font-extrabold tracking-tight text-[#0F294A]">
                        Configure Officer Profile
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
                        Set your Lead Monitoring Officer name and jurisdiction scope to initialize
                        the Supabase console.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onLogout()}
                      className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Switch</span>
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Verified Admin Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-emerald-600 absolute left-3.5 top-3.5" />
                        <input
                          type="email"
                          value={authUser.email || ''}
                          readOnly
                          className="w-full h-11 pl-10 pr-3.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Officer Full Name *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Engr. Maria Santos"
                          className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Jurisdiction Scope
                      </label>
                      <div className="relative">
                        <Building2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5 pointer-events-none" />
                        <select
                          value={regionScope}
                          onChange={(e) => handleRegionChange(e.target.value)}
                          className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl text-[#0F172A] focus:border-[#0F294A] focus:outline-none"
                        >
                          <option value="ALL">Central Office (All 17 Regions Nationwide)</option>
                          {DPWH_REGIONS.map((reg) => (
                            <option key={reg.id} value={reg.id}>
                              {reg.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {regionScope !== 'ALL' && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          District Engineering Office (DEO)
                        </label>
                        <select
                          value={districtScope}
                          onChange={(e) => setDistrictScope(e.target.value)}
                          className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-xl text-[#0F172A] focus:border-[#0F294A] focus:outline-none"
                        >
                          <option value="ALL">All DEOs in {regionScope}</option>
                          {districtsInRegion.map((dist) => (
                            <option key={dist.id} value={dist.id}>
                              {dist.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                      {error}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-12 rounded-xl bg-[#0F294A] hover:bg-[#173863] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>{isLoading ? 'Initializing Console...' : 'Initialize & Enter Console'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}

              {accessState === 'unauthorized' && authUser && (
                <div className="space-y-5">
                  <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-[#D97706] flex items-center justify-center">
                    <ShieldAlert className="w-6 h-6" />
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="text-xl font-extrabold text-[#0F294A]">
                      Authorized DPWH Personnel Only
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      The account{' '}
                      <span className="font-semibold text-[#0F294A]">{authUser.email}</span> is not
                      currently listed in <code className="font-mono">public.officers</code> as an
                      active DPWH monitoring officer.
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                    <div className="text-[11px] font-semibold text-slate-500">Account User ID</div>
                    <div className="font-mono text-xs text-[#0F294A] break-all">{authUser.id}</div>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onLogout()}
                    className="w-full h-11 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out &amp; Switch Account</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
