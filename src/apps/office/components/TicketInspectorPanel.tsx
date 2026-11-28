import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  ShieldCheck,
  X,
  ZoomIn
} from 'lucide-react';
import { TICKET_STATUSES } from '../../../shared/catalog/presets';
import { CitizenProfile, ComplaintTicket, TicketStatus, TicketUpdates } from '../../../shared/types';
import { downloadEvidenceImage } from '../../../shared/utils/export';

interface TicketInspectorPanelProps {
  ticket: ComplaintTicket;
  onInspectCitizen: (citizen: CitizenProfile) => void;
  onZoomPhoto: (ticket: ComplaintTicket) => void;
  onUpdateTicket: (ticketId: string, updates: TicketUpdates) => void;
  onClose?: () => void;
}

function getStatusColorClass(status: TicketStatus): string {
  switch (status) {
    case 'Submitted':
      return 'text-red-600';
    case 'Verified':
      return 'text-[#0F294A]';
    case 'Crew Dispatched':
      return 'text-[#D97706]';
    case 'Resolved':
      return 'text-emerald-700';
    default:
      return 'text-slate-600';
  }
}

export function TicketInspectorPanel({
  ticket,
  onInspectCitizen,
  onZoomPhoto,
  onUpdateTicket,
  onClose
}: TicketInspectorPanelProps) {
  const [statusDraft, setStatusDraft] = useState<TicketStatus>(ticket.status);
  const [remarkDraft, setRemarkDraft] = useState(ticket.remarks || '');
  const [resolutionDraft, setResolutionDraft] = useState(ticket.resolutionNote || '');

  useEffect(() => {
    setStatusDraft(ticket.status);
    setRemarkDraft(ticket.remarks || '');
    setResolutionDraft(ticket.resolutionNote || '');
  }, [ticket]);

  const handleSaveUpdate = () => {
    onUpdateTicket(ticket.id, {
      status: statusDraft,
      remarks: remarkDraft.trim() || ticket.remarks,
      resolutionNote:
        statusDraft === 'Resolved'
          ? resolutionDraft.trim() || 'Field repair verified and closed by District Maintenance.'
          : resolutionDraft.trim()
    });
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
      {/* Header Bar */}
      <div className="px-4 py-3.5 border-b border-slate-100 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs sm:text-sm font-bold text-[#0F294A]">
              {ticket.id}
            </span>
            <span className="text-slate-300">·</span>
            <span className={`text-xs font-semibold ${getStatusColorClass(ticket.status)}`}>
              {ticket.status}
            </span>
            {ticket.isOverridden && (
              <>
                <span className="text-slate-300">·</span>
                <span className="text-[11px] font-medium text-[#D97706]">Manual DEO Override</span>
              </>
            )}
          </div>
          <h2 className="text-base font-bold text-[#0F172A] leading-snug mt-1">
            {ticket.category}
          </h2>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
            <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{ticket.locationText}</span>
          </p>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 shrink-0 cursor-pointer"
            aria-label="Close ticket inspector"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Inspector Content */}
      <div className="p-4 space-y-4">
        {/* Clickable Evidence Photo + Full Zoom Overlay */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onZoomPhoto(ticket)}
            className="relative group block w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
            aria-label="Open complaint photo in full view with zoom"
          >
            <img
              src={ticket.photoUrl}
              alt={`Geo-tagged evidence for ${ticket.id}`}
              className="w-full h-48 sm:h-52 object-cover block transition-transform duration-200 group-hover:scale-[1.02]"
            />
            <span className="absolute bottom-3 right-3 bg-slate-950/80 group-hover:bg-[#0F294A] text-white text-xs font-semibold px-3 py-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-xs transition-colors">
              <ZoomIn className="w-3.5 h-3.5" />
              <span>Zoom Full View</span>
            </span>
          </button>

          <div className="flex items-center justify-between text-xs">
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {ticket.lat.toFixed(6)}° N, {ticket.lng.toFixed(6)}° E
            </span>
            <button
              type="button"
              onClick={() => downloadEvidenceImage(ticket)}
              className="inline-flex items-center gap-1 font-semibold text-[#0F294A] hover:underline cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JPG</span>
            </button>
          </div>
        </div>

        {/* Structured Telemetry & Complainant KYC Row */}
        <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-3">
            <span className="text-slate-500 shrink-0">Assigned DEO</span>
            <span className="font-semibold text-[#0F172A] text-right">{ticket.districtName}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500 shrink-0">Reported (PHT)</span>
            <span className="font-mono text-[#0F172A] tabular-nums">{ticket.submittedAt}</span>
          </div>
          {ticket.status !== 'Resolved' && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 shrink-0">Response SLA</span>
              <span className="font-mono font-semibold text-[#D97706] inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3.5 h-3.5" />
                {ticket.slaHoursRemaining}h remaining
              </span>
            </div>
          )}

          <div className="pt-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={ticket.citizen.selfieUrl}
                alt={ticket.citizen.fullName}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0">
                <div className="font-semibold text-[#0F172A] flex items-center gap-1 truncate">
                  <span className="truncate">{ticket.citizen.fullName}</span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                </div>
                <div className="font-mono text-[11px] text-slate-500 truncate">
                  {ticket.citizen.phone}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onInspectCitizen(ticket.citizen)}
              className="h-8 px-2.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[#0F294A] text-[11px] font-semibold shrink-0 transition-colors cursor-pointer"
            >
              View KYC Dossier
            </button>
          </div>
        </div>

        {/* Citizen Field Description */}
        <div className="space-y-1">
          <div className="text-xs font-semibold text-slate-500">Citizen Field Description</div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{ticket.description}</p>
        </div>

        {/* Dispatch & Resolution Controls */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div>
            <label
              htmlFor={`status-select-${ticket.id}`}
              className="block text-xs font-semibold text-[#0F294A] mb-1.5"
            >
              Ticket Status
            </label>
            <select
              id={`status-select-${ticket.id}`}
              value={statusDraft}
              onChange={(e) => setStatusDraft(e.target.value as TicketStatus)}
              className="w-full h-11 px-3 text-sm font-semibold bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:bg-white focus:border-[#0F294A] focus:outline-none transition-colors"
            >
              {TICKET_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`remarks-input-${ticket.id}`}
              className="block text-xs font-semibold text-[#0F294A] mb-1.5"
            >
              Official Dispatch Remarks
            </label>
            <textarea
              id={`remarks-input-${ticket.id}`}
              rows={2}
              value={remarkDraft}
              onChange={(e) => setRemarkDraft(e.target.value)}
              placeholder="Assign maintenance crew, equipment, or inspection note..."
              className="w-full px-3 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:border-[#0F294A] focus:outline-none transition-colors resize-none"
            />
          </div>

          <div>
            <label
              htmlFor={`resolution-input-${ticket.id}`}
              className="block text-xs font-semibold text-[#0F294A] mb-1.5"
            >
              Resolution Note {statusDraft === 'Resolved' ? '(Closing Proof)' : '(Optional)'}
            </label>
            <input
              id={`resolution-input-${ticket.id}`}
              type="text"
              value={resolutionDraft}
              onChange={(e) => setResolutionDraft(e.target.value)}
              placeholder="Field repair verification details..."
              className="w-full h-11 px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:border-[#0F294A] focus:outline-none transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleSaveUpdate}
            className="w-full h-12 bg-[#0F294A] hover:bg-[#163B6B] text-white rounded-xl text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save Dispatch Update</span>
          </button>
        </div>
      </div>
    </section>
  );
}
