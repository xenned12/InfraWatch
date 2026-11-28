import { ChevronRight, Clock, MapPin, Search, ShieldCheck, ZoomIn } from 'lucide-react';
import { SEVERITY_OPTIONS, TICKET_STATUSES } from '../../../shared/catalog/presets';
import { CitizenProfile, ComplaintTicket, TicketStatus, TicketStatusFilter } from '../../../shared/types';

interface ComplaintQueuePanelProps {
  complaints: ComplaintTicket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticketId: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  statusFilter: TicketStatusFilter;
  onStatusFilterChange: (status: TicketStatusFilter) => void;
  onInspectCitizen: (citizen: CitizenProfile) => void;
  onZoomPhoto: (ticket: ComplaintTicket) => void;
  maxHeightClassName?: string;
  showMobileChevron?: boolean;
}

const STATUS_TABS: Array<{ id: TicketStatusFilter; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'Submitted', label: 'Submitted' },
  { id: 'Verified', label: 'Verified' },
  { id: 'Crew Dispatched', label: 'Dispatched' },
  { id: 'Resolved', label: 'Resolved' }
];

// Keep TS synced with TICKET_STATUSES
void TICKET_STATUSES;

function getStatusTextClass(status: TicketStatus): string {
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

function getSeverityTextClass(severity: ComplaintTicket['severity']): string {
  if (severity === 'high') return 'text-red-600 font-semibold';
  if (severity === 'medium') return 'text-[#D97706] font-medium';
  return 'text-slate-500 font-medium';
}

function getShortSeverityLabel(severity: ComplaintTicket['severity']): string {
  if (severity === 'high') return 'Critical';
  if (severity === 'medium') return 'Moderate';
  const found = SEVERITY_OPTIONS.find((s) => s.id === severity);
  return found ? found.label.split(' ')[0] : 'Minor';
}

export function ComplaintQueuePanel({
  complaints,
  selectedTicketId,
  onSelectTicket,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onInspectCitizen,
  onZoomPhoto,
  maxHeightClassName = 'lg:max-h-[620px]',
  showMobileChevron = false
}: ComplaintQueuePanelProps) {
  return (
    <section className="bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
      {/* Search & Segmented Status Filter */}
      <div className="p-3.5 border-b border-slate-100 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0F294A]">Incoming Queue</h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {complaints.length} {complaints.length === 1 ? 'report' : 'reports'}
          </span>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search ID, location, defect, or citizen..."
            className="w-full h-10 pl-9 pr-3 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] placeholder:text-slate-400 focus:bg-white focus:border-[#0F294A] focus:outline-none transition-colors"
          />
        </div>

        <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-0.5 overflow-x-auto">
          {STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onStatusFilterChange(tab.id)}
                className={`flex-1 min-w-fit px-2.5 py-1.5 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-white text-[#0F294A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F294A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Complaint Ticket List */}
      <div className={`divide-y divide-slate-100 overflow-y-auto ${maxHeightClassName}`}>
        {complaints.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <div className="text-sm font-semibold text-[#0F294A]">No matching reports</div>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Adjust your search keyword, jurisdiction scope, or status tab to view complaints.
            </p>
          </div>
        ) : (
          complaints.map((ticket) => {
            const isSelected = selectedTicketId === ticket.id;

            return (
              <div
                key={ticket.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectTicket(ticket.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTicket(ticket.id);
                  }
                }}
                className={`p-3.5 transition-colors cursor-pointer outline-none focus-visible:bg-slate-50 ${
                  isSelected ? 'bg-[#0F294A]/[0.04]' : 'hover:bg-slate-50/80'
                }`}
              >
                {/* Row 1: Ticket ID & Semantic Status */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {isSelected && (
                      <span
                        className="w-2 h-2 rounded-full bg-[#0F294A] shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    <span className="font-mono text-xs font-bold text-[#0F294A] truncate">
                      {ticket.id}
                    </span>
                  </div>
                  <span
                    className={`text-[11px] font-semibold shrink-0 ${getStatusTextClass(
                      ticket.status
                    )}`}
                  >
                    {ticket.status}
                  </span>
                </div>

                {/* Row 2: Evidence Thumbnail & Primary Content */}
                <div className="flex gap-3 items-start">
                  <div className="relative shrink-0 group">
                    <img
                      src={ticket.photoUrl}
                      alt={ticket.category}
                      className="w-20 h-20 rounded-xl object-cover border border-slate-200 bg-slate-100 block"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onZoomPhoto(ticket);
                      }}
                      className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-lg bg-slate-950/75 hover:bg-[#0F294A] text-white flex items-center justify-center transition-colors cursor-pointer"
                      aria-label={`Zoom photo for ${ticket.id}`}
                      title="Zoom Full View"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="text-sm font-bold text-[#0F172A] leading-snug line-clamp-1">
                      {ticket.category}
                    </div>
                    <div className="text-xs text-slate-600 flex items-center gap-1 min-w-0">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{ticket.locationText}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-[11px]">
                      <span className={getSeverityTextClass(ticket.severity)}>
                        {getShortSeverityLabel(ticket.severity)}
                      </span>
                      {ticket.status !== 'Resolved' && (
                        <>
                          <span className="text-slate-300">·</span>
                          <span className="font-mono text-slate-500 inline-flex items-center gap-1 tabular-nums">
                            <Clock className="w-3 h-3" />
                            SLA {ticket.slaHoursRemaining}h
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Row 3: DEO & Verified Complainant */}
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-500 truncate">{ticket.districtName}</span>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onInspectCitizen(ticket.citizen);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:text-emerald-800 hover:underline cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{ticket.citizen.fullName.split(' ')[0]}</span>
                    </button>

                    {showMobileChevron && (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-[#0F294A]">
                        <span>Inspect</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
