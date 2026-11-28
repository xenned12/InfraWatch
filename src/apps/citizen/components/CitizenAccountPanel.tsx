import {
  CloudOff,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Smartphone,
  Wifi
} from 'lucide-react';
import { CitizenProfile } from '../../../shared/types';
import { PWAInstallButton } from './PWAInstallButton';

interface CitizenAccountPanelProps {
  citizen: CitizenProfile;
  isOnline: boolean;
  ticketCount: number;
  offlineQueueCount: number;
  canPromptInstall: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'manual'>;
  onLogout: () => void;
}

export function CitizenAccountPanel({
  citizen,
  isOnline,
  ticketCount,
  offlineQueueCount,
  canPromptInstall,
  isInstalled,
  isIOS,
  isInIframe,
  onPromptInstall,
  onLogout
}: CitizenAccountPanelProps) {
  return (
    <div className="max-w-3xl space-y-5">
      {/* Verified Profile Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100">
          <img
            src={citizen.selfieUrl}
            alt={citizen.fullName}
            className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-[#0F294A] truncate">{citizen.fullName}</h2>
            <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5 mt-0.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>KYC Verified Complainant</span>
            </p>
          </div>
          <div className="flex items-center gap-4 sm:text-right pt-1 sm:pt-0">
            <div>
              <div className="font-mono text-xl font-bold text-[#0F294A] tabular-nums">
                {ticketCount}
              </div>
              <div className="text-xs text-slate-500">Submitted</div>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <div className="font-mono text-xl font-bold text-amber-700 tabular-nums">
                {offlineQueueCount}
              </div>
              <div className="text-xs text-slate-500">Queued</div>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 text-sm">
          <div className="flex items-start gap-3">
            <Phone className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <dt className="text-xs font-medium text-slate-500">Philippine Mobile</dt>
              <dd className="font-mono text-sm font-medium text-[#0F172A] mt-0.5 truncate">
                {citizen.phone}
              </dd>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            <div className="min-w-0">
              <dt className="text-xs font-medium text-slate-500">Official Email</dt>
              <dd className="text-sm font-medium text-[#0F172A] mt-0.5 truncate">
                {citizen.email}
              </dd>
            </div>
          </div>
        </dl>
      </section>

      {/* Connectivity & PWA Installability Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-[#0F294A] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0F294A]">App Installation &amp; Offline Sync</h3>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Install Infra-Watch directly from your browser for full-screen mobile reporting and
                automatic background queuing when signal drops.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between py-3 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="flex items-center gap-2">
            {isOnline ? (
              <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <CloudOff className="w-4 h-4 text-amber-600 shrink-0" />
            )}
            <span className="font-semibold text-[#0F172A]">
              {isOnline ? 'Online · Direct Server Sync' : 'Offline · Queue Mode Active'}
            </span>
          </div>
          <span className="font-mono text-slate-500 tabular-nums">
            {offlineQueueCount} queued
          </span>
        </div>

        <PWAInstallButton
          canPromptInstall={canPromptInstall}
          isInstalled={isInstalled}
          isIOS={isIOS}
          isInIframe={isInIframe}
          onPromptInstall={onPromptInstall}
          variant="card"
        />
      </section>

      {/* Sign Out Action */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#0F172A]">Sign Out</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Revokes your active Citizen Field Reporter session on this device.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="min-h-[44px] px-4 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-sm font-semibold flex items-center gap-2 shrink-0 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Log Out</span>
        </button>
      </section>
    </div>
  );
}
