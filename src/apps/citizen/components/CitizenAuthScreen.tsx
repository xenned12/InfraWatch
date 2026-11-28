import React, { useEffect, useRef, useState } from 'react';
import { User as SupabaseUser } from '@supabase/supabase-js';
import {
  AlertTriangle,
  ArrowRight,
  Camera,
  Check,
  Compass,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Upload,
  User,
  WifiOff
} from 'lucide-react';
import { formatPhtTimestamp } from '../../../shared/utils/routing';
import { isValidEmail, isValidPHPhone, sanitizePhoneInput } from '../../../shared/utils/validation';
import {
  encodeBoundedJpeg,
  MAX_SELFIE_DATA_URL_LENGTH,
  readImageFileAsDataUrl,
  stampSelfieKycFooter
} from '../../../shared/utils/watermark';
import { useCamera } from '../hooks/useCamera';
import { CitizenEmailAuthPayload, CitizenKycPayload } from '../hooks/useCitizenAuth';
import { CitizenBrandMark } from './CitizenBrandMark';
import { PWAInstallButton } from './PWAInstallButton';

interface CitizenAuthScreenProps {
  isConfigured: boolean;
  authReady: boolean;
  authUser: SupabaseUser | null;
  isLoading: boolean;
  canPromptInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
  onSignInWithEmail: (payload: CitizenEmailAuthPayload) => Promise<unknown>;
  onSignUpWithEmail: (
    payload: CitizenEmailAuthPayload
  ) => Promise<{ needsEmailConfirmation: boolean }>;
  onSignInWithGoogle: () => Promise<void>;
  onCompleteKyc: (payload: CitizenKycPayload) => Promise<unknown>;
  onLogout: () => Promise<void>;
}

interface KycErrors {
  fullName?: string;
  phone?: string;
  selfie?: string;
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

export function CitizenAuthScreen({
  isConfigured,
  authReady,
  authUser,
  isLoading,
  canPromptInstall,
  isInstalled,
  isIOS,
  isInIframe,
  onPromptInstall,
  onSignInWithEmail,
  onSignUpWithEmail,
  onSignInWithGoogle,
  onCompleteKyc,
  onLogout
}: CitizenAuthScreenProps) {
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [infoNotice, setInfoNotice] = useState('');
  const [serverError, setServerError] = useState('');

  const defaultName =
    (authUser?.user_metadata?.full_name as string | undefined) ||
    (authUser?.user_metadata?.name as string | undefined) ||
    '';

  const [fullName, setFullName] = useState(defaultName);
  const [phoneInput, setPhoneInput] = useState('');
  const [selfieDataUrl, setSelfieDataUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<KycErrors>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (defaultName && !fullName) {
      setFullName(defaultName);
    }
  }, [defaultName, fullName]);

  const {
    videoRef,
    isActive: cameraActive,
    error: cameraError,
    startCamera: startSelfieCamera,
    stopCamera: stopSelfieCamera
  } = useCamera({
    facingMode: 'user',
    idealWidth: 640,
    idealHeight: 640,
    fallbackErrorMessage:
      'Live browser camera permission was denied or unavailable. Use "Device Camera" to provide a real selfie photo.'
  });

  const captureLiveSelfieFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const size = 320;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.translate(size, 0);
    ctx.scale(-1, 1);
    const vW = video.videoWidth || 320;
    const vH = video.videoHeight || 320;
    const minSide = Math.min(vW, vH);
    const sx = (vW - minSide) / 2;
    const sy = (vH - minSide) / 2;
    ctx.drawImage(video, sx, sy, minSide, minSide, 0, 0, size, size);
    ctx.restore();

    const nowStr = formatPhtTimestamp();
    ctx.fillStyle = '#0F294A';
    ctx.fillRect(0, size - 40, size, 40);
    ctx.fillStyle = '#34D399';
    ctx.font = 'bold 11px monospace';
    ctx.fillText('KYC LIVE SELFIE CAPTURED', 12, size - 23);
    ctx.fillStyle = '#F8FAFC';
    ctx.font = '10px monospace';
    ctx.fillText(nowStr, 12, size - 8);

    setSelfieDataUrl(encodeBoundedJpeg(canvas, MAX_SELFIE_DATA_URL_LENGTH, 0.78));
    setErrors((prev) => ({ ...prev, selfie: undefined }));
    stopSelfieCamera();
  };

  const handleNativeSelfieCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrors((prev) => ({ ...prev, selfie: 'Please capture a valid JPEG or PNG image.' }));
      return;
    }

    try {
      const rawUrl = await readImageFileAsDataUrl(file);
      const stamped = await stampSelfieKycFooter(rawUrl, formatPhtTimestamp());
      setSelfieDataUrl(stamped);
      setErrors((prev) => ({ ...prev, selfie: undefined }));
    } catch {
      setErrors((prev) => ({
        ...prev,
        selfie: 'Unable to process the selected selfie image. Please try again.'
      }));
    }
  };

  const handleEmailAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    setInfoNotice('');

    if (!isValidEmail(emailInput)) {
      setServerError('Enter a valid email address.');
      return;
    }
    if (passwordInput.length < 8) {
      setServerError('Password must be at least 8 characters.');
      return;
    }

    try {
      if (authTab === 'login') {
        await onSignInWithEmail({ email: emailInput.trim(), password: passwordInput });
      } else {
        const res = await onSignUpWithEmail({ email: emailInput.trim(), password: passwordInput });
        if (res.needsEmailConfirmation) {
          setInfoNotice(
            'Check your inbox to confirm your email address, then sign in to complete your 1-time KYC profile.'
          );
          setAuthTab('login');
        }
      }
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleGoogleLogin = async () => {
    setServerError('');
    setInfoNotice('');
    try {
      await onSignInWithGoogle();
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to start Google sign-in.');
    }
  };

  const handleKycSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError('');
    const nextErrors: KycErrors = {};

    if (fullName.trim().length < 3) {
      nextErrors.fullName = 'Enter your full legal name (minimum 3 characters).';
    }
    if (!isValidPHPhone(phoneInput)) {
      nextErrors.phone =
        'Enter a valid Philippine mobile number (+639XXXXXXXXX or 09XXXXXXXXX).';
    }
    if (!selfieDataUrl) {
      nextErrors.selfie = 'A real complainant selfie photo is required for KYC verification.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !selfieDataUrl) return;

    try {
      await onCompleteKyc({
        fullName: fullName.trim(),
        phone: phoneInput,
        selfieUrl: selfieDataUrl
      });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to save KYC verification.');
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-[calc(100vh-3.5rem)] lg:min-h-screen flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl px-6 py-5 text-xs font-mono text-slate-500">
          Connecting to DPWH Infra-Watch cloud...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-3.5rem)] lg:min-h-screen flex items-center justify-center px-4 py-6 sm:py-10 lg:px-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Desktop Editorial / Civic Overview Column */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between space-y-8 pt-4">
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <CitizenBrandMark size="lg" />
              <div>
                <div className="text-lg font-extrabold tracking-tight text-[#0F294A] leading-tight">
                  DPWH Infra-Watch
                </div>
                <div className="text-xs font-medium text-slate-500">
                  Citizen Field Reporter Platform
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl font-extrabold tracking-tight text-[#0F294A] leading-[1.15]">
                Report road &amp; public facility hazards directly to DPWH.
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Capture geo-tagged evidence from your phone or desktop. Every report syncs in real
                time to the exact DPWH District Engineering Office covering your location.
              </p>
            </div>

            <div className="space-y-4 pt-2 border-t border-slate-200">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F294A]">Automatic District Routing</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Uses live GPS and reverse geocoding across all 17 Philippine regions.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F294A]">Tamper-Evident Photo Stamps</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Coordinates, timestamp, and assigned office are burned directly into photos.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center shrink-0">
                  <WifiOff className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#0F294A]">Installable Offline PWA</h2>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Queue field reports in dead zones and sync automatically once signal returns.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2">
            <PWAInstallButton
              canPromptInstall={canPromptInstall}
              isInstalled={isInstalled}
              isIOS={isIOS}
              isInIframe={isInIframe}
              onPromptInstall={onPromptInstall}
              variant="sidebar"
              label="Install Infra-Watch App"
            />
          </div>
        </div>

        {/* Auth / KYC Card */}
        <div className="lg:col-span-7 w-full max-w-xl mx-auto lg:max-w-none bg-white border border-slate-200 rounded-2xl overflow-hidden">
          {!isConfigured ? (
            <div className="p-6 sm:p-8 space-y-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-[#D97706] flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h2 className="text-xl font-bold text-[#0F294A]">Supabase Setup Required</h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Add <span className="font-mono text-[#0F294A]">VITE_SUPABASE_URL</span> and{' '}
                  <span className="font-mono text-[#0F294A]">VITE_SUPABASE_ANON_KEY</span> to your
                  environment variables and run{' '}
                  <span className="font-mono text-[#0F294A]">supabase/schema.sql</span> in your
                  Supabase SQL Editor to activate citizen sign-in and live reporting.
                </p>
              </div>
            </div>
          ) : !authUser ? (
            <div>
              {/* Segmented Mode Switcher */}
              <div className="p-3 sm:p-4 border-b border-slate-100 bg-slate-50/70">
                <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/70">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('login');
                      setServerError('');
                    }}
                    className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-white text-[#0F294A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthTab('register');
                      setServerError('');
                    }}
                    className={`min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-white text-[#0F294A] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>
              </div>

              <form onSubmit={handleEmailAuthSubmit} className="p-6 sm:p-7 space-y-5">
                <div>
                  <h2 className="text-xl font-bold text-[#0F294A]">
                    {authTab === 'login' ? 'Welcome back' : 'Create citizen account'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    {authTab === 'login'
                      ? 'Sign in to report hazards and track live DPWH office dispatch.'
                      : 'Sign up with your email or Google account, then complete a 1-time KYC check.'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleGoogleLogin()}
                  className="w-full h-11 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F294A] font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </button>

                <div className="relative flex items-center justify-center">
                  <div className="border-t border-slate-200 w-full" />
                  <span className="bg-white px-3 text-[11px] font-medium text-slate-400 shrink-0">
                    or continue with email
                  </span>
                  <div className="border-t border-slate-200 w-full" />
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        value={emailInput}
                        onChange={(e) => setEmailInput(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Password {authTab === 'register' ? '(minimum 8 characters)' : ''}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="password"
                        value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        placeholder={
                          authTab === 'login' ? 'Enter your password' : 'Create a strong password'
                        }
                        className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {infoNotice && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
                    {infoNotice}
                  </div>
                )}

                {serverError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                    {serverError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-12 rounded-xl bg-[#0F294A] hover:bg-[#173863] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <span>
                    {isLoading
                      ? 'Please wait...'
                      : authTab === 'login'
                        ? 'Sign In'
                        : 'Create Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleKycSubmit} className="p-5 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#D97706]">
                    Step 2 of 2 · One-Time Setup
                  </div>
                  <h2 className="text-xl font-bold text-[#0F294A] mt-0.5">
                    Complete Complainant KYC
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Add your Philippine mobile number and live selfie to activate official DPWH
                    reporting.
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Verified Account Email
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
                    Full Legal Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Juan Dela Cruz"
                      className="w-full h-11 pl-10 pr-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                    />
                  </div>
                  {errors.fullName && (
                    <p className="text-xs text-red-600 font-medium mt-1">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    PH Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(sanitizePhoneInput(e.target.value))}
                      placeholder="+639171234567"
                      className="w-full h-11 pl-10 pr-16 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none"
                    />
                    {phoneInput && (
                      <span
                        className={`absolute right-3 top-3 text-[11px] font-mono font-semibold ${
                          isValidPHPhone(phoneInput) ? 'text-emerald-600' : 'text-red-600'
                        }`}
                      >
                        {isValidPHPhone(phoneInput) ? 'Valid' : 'Check'}
                      </span>
                    )}
                  </div>
                  {errors.phone && (
                    <p className="text-xs text-red-600 font-medium mt-1">{errors.phone}</p>
                  )}
                </div>
              </div>

              {/* Complainant Selfie Capture */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Complainant Live Selfie (KYC)
                  </label>
                  <span className="font-mono text-[11px] text-slate-400">Required</span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  {selfieDataUrl ? (
                    <div className="flex items-center gap-3.5">
                      <img
                        src={selfieDataUrl}
                        alt="Captured complainant selfie"
                        className="w-20 h-20 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <Check className="w-4 h-4 shrink-0" />
                          <span>Selfie Captured</span>
                        </div>
                        <p className="text-xs text-slate-500">
                          Timestamped and stored privately in your verified KYC record.
                        </p>
                        <button
                          type="button"
                          onClick={() => setSelfieDataUrl(null)}
                          className="text-xs font-semibold text-[#0F294A] hover:underline cursor-pointer"
                        >
                          Retake photo
                        </button>
                      </div>
                    </div>
                  ) : cameraActive ? (
                    <div className="space-y-3">
                      <div className="relative w-full aspect-square max-h-[240px] mx-auto bg-slate-950 rounded-xl overflow-hidden">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          muted
                          className="w-full h-full object-cover scale-x-[-1]"
                        />
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-36 h-48 border-2 border-dashed border-amber-400 rounded-full" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={stopSelfieCamera}
                          className="min-h-[44px] rounded-xl text-xs font-semibold border border-slate-300 bg-white text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={captureLiveSelfieFrame}
                          className="min-h-[44px] rounded-xl text-xs font-semibold bg-[#D97706] hover:bg-[#B45309] text-white flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Capture Selfie</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="py-2 text-center space-y-3">
                      <p className="text-xs text-slate-600">
                        Take a real front-camera photo to verify your complainant account.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => void startSelfieCamera()}
                          className="min-h-[44px] px-4 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Camera className="w-4 h-4" />
                          <span>Open Front Camera</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => nativeCameraInputRef.current?.click()}
                          className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0F294A] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          <span>Device Camera</span>
                        </button>
                      </div>
                      {cameraError && (
                        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-left">
                          {cameraError}
                        </p>
                      )}
                    </div>
                  )}
                  <canvas ref={canvasRef} className="hidden" />
                  <input
                    ref={nativeCameraInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    capture="user"
                    onChange={(e) => void handleNativeSelfieCapture(e)}
                    className="hidden"
                  />
                </div>
                {errors.selfie && (
                  <p className="text-xs text-red-600 font-medium mt-1">{errors.selfie}</p>
                )}
              </div>

              {serverError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {serverError}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-xl bg-[#0F294A] hover:bg-[#173863] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{isLoading ? 'Saving KYC Profile...' : 'Complete Verification & Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
