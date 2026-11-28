import { CheckCircle2, FileText, Plus, WifiOff } from 'lucide-react';
import { ComplaintTicket } from '../../../shared/types';

interface SubmissionReceiptProps {
  ticket: ComplaintTicket;
  citizenEmail: string;
  onSubmitAnother: () => void;
  onViewTickets: () => void;
}

export function SubmissionReceipt({
  ticket,
  citizenEmail,
  onSubmitAnother,
  onViewTickets
}: SubmissionReceiptProps) {
  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div
          className={`p-5 sm:p-6 border-b ${
            ticket.queuedOffline
              ? 'bg-amber-50/70 border-amber-200'
              : 'bg-emerald-50/70 border-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            {ticket.queuedOffline ? (
              <>
                <WifiOff className="w-4 h-4 text-amber-700" />
                <span className="text-amber-800">Saved in Offline Queue</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                <span className="text-emerald-800">Transmitted to DPWH District Office</span>
              </>
            )}
          </div>
          <h2 className="text-2xl font-bold text-[#0F294A] font-mono mt-2">{ticket.id}</h2>
          <p className="text-sm text-slate-600 mt-1">
            {ticket.queuedOffline
              ? 'Your report is saved locally and will automatically transmit once internet returns.'
              : `Routed directly to ${ticket.districtName}. Receipt logged for ${citizenEmail}.`}
          </p>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <div className="md:col-span-6">
            <img
              src={ticket.photoUrl}
              alt="Submitted geo-tagged evidence"
              className="w-full rounded-xl border border-slate-200 object-cover aspect-[4/3]"
            />
          </div>

          <div className="md:col-span-6 space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-500">Defect Category</div>
              <div className="text-sm font-bold text-[#0F294A] mt-0.5">{ticket.category}</div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Assigned DPWH Office</div>
              <div className="text-sm font-semibold text-[#0F172A] mt-0.5">
                {ticket.districtName}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Coordinates</div>
              <div className="font-mono text-sm text-[#0F172A] mt-0.5 tabular-nums">
                {ticket.lat.toFixed(5)}° N, {ticket.lng.toFixed(5)}° E
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Location</div>
              <div className="text-sm text-slate-700 mt-0.5">{ticket.locationText}</div>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onSubmitAnother}
            className="min-h-[48px] rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0F294A] font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Submit Another Report</span>
          </button>
          <button
            type="button"
            onClick={onViewTickets}
            className="min-h-[48px] rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
            <span>View My Reports</span>
          </button>
        </div>
      </div>
    </div>
  );
}
