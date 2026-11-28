import { useEffect } from 'react';
import { Mail, Phone, ShieldCheck, X } from 'lucide-react';
import { CitizenProfile } from '../../../shared/types';

interface KycDossierModalProps {
  citizen: CitizenProfile | null;
  onClose: () => void;
}

export function KycDossierModal({ citizen, onClose }: KycDossierModalProps) {
  useEffect(() => {
    if (!citizen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [citizen, onClose]);

  if (!citizen) return null;

  return (
    <div
      className="fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Verified Complainant KYC Dossier"
    >
      <div
        className="bg-white border border-slate-200 rounded-t-3xl sm:rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-5 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto sm:hidden" />

        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-base text-[#0F294A]">Complainant KYC Dossier</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <img
            src={citizen.selfieUrl}
            alt={citizen.fullName}
            className="w-24 h-24 rounded-2xl object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0 space-y-2">
            <div>
              <div className="text-[11px] font-medium text-slate-400">Full Legal Name</div>
              <div className="font-bold text-base text-[#0F294A] truncate">{citizen.fullName}</div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-slate-700">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{citizen.phone}</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate">{citizen.email}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900 leading-relaxed">
          Live front-camera liveness capture and Philippine mobile format verified at registration.
        </div>
      </div>
    </div>
  );
}
