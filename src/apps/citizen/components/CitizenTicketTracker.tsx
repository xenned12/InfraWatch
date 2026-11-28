import { useState, useMemo } from 'react';
import { FileText, Plus, RefreshCw, Search, WifiOff, X } from 'lucide-react';
import { ComplaintTicket, TicketStatus } from '../../../shared/types';

interface CitizenTicketTrackerProps {
  complaints: ComplaintTicket[];
  offlineQueue: ComplaintTicket[];
  isLoading: boolean;
  onRefresh: () => void;
  onNewReport: () => void;
}

type ReportFilter = 'all' | 'active' | 'resolved';

function getStatusColor(status: TicketStatus): string {
  switch (status) {
    case 'Resolved':
      return 'text-emerald-700';
    case 'Crew Dispatched':
      return 'text-amber-700';
    case 'Verified':
      return 'text-blue-700';
    default:
      return 'text-slate-600';
  }
}

export function CitizenTicketTracker({
  complaints,
  offlineQueue,
  isLoading,
  onRefresh,
  onNewReport
}: CitizenTicketTrackerProps) {
  const [filter, setFilter] = useState<ReportFilter>('all');
  const [ticketSearch, setTicketSearch] = useState('');
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; title: string } | null>(null);

  const visibleTickets = useMemo(() => {
    const q = ticketSearch.trim().toLowerCase();
    return complaints.filter((c) => {
      if (filter === 'active' && c.status === 'Resolved') return false;
      if (filter === 'resolved' && c.status !== 'Resolved') return false;
      if (!q) return true;
      return (
        c.id.toLowerCase().includes(q) ||
        c.locationText.toLowerCase().includes(q) ||
        c.districtName.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [complaints, filter, ticketSearch]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Offline Queue Notice */}
      {offlineQueue.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3">
          <WifiOff className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="text-sm font-bold text-amber-950">
              {offlineQueue.length} report{offlineQueue.length > 1 ? 's' : ''} queued offline
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              Queued reports will transmit automatically to their assigned DPWH District Engineering
              Offices as soon as internet connectivity returns.
            </p>
          </div>
        </div>
      )}

      {/* Segmented Filter + Search + Sync Controls */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="grid grid-cols-3 p-1 rounded-xl bg-slate-200/70 md:w-72 shrink-0">
          {(['all', 'active', 'resolved'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`min-h-[38px] rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                filter === tab
                  ? 'bg-white text-[#0F294A] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={ticketSearch}
              onChange={(e) => setTicketSearch(e.target.value)}
              placeholder="Search by ticket ID, location, defect, or DEO..."
              className="w-full h-10 pl-10 pr-3.5 text-sm bg-white border border-slate-200 rounded-xl focus:border-[#0F294A] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isLoading}
            className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F294A] flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            title="Sync latest status from DPWH server"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {/* Report List / Responsive Grid */}
      {visibleTickets.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <FileText className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#0F294A]">
              {complaints.length === 0 ? 'No reports submitted yet' : 'No matching reports'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
              {complaints.length === 0
                ? 'Capture a geo-tagged photo of a road, streetlight, pole, or public facility defect to notify DPWH.'
                : 'Try adjusting your filter or search query.'}
            </p>
          </div>
          {complaints.length === 0 && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onNewReport}
                className="min-h-[44px] px-5 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Report an Incident</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5 sm:gap-4">
          {visibleTickets.map((ticket) => (
            <article
              key={ticket.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 flex gap-3.5 sm:gap-4 hover:border-slate-300 transition-colors"
            >
              <button
                type="button"
                onClick={() =>
                  setPreviewPhoto({
                    url: ticket.photoUrl,
                    title: `${ticket.id} — ${ticket.category}`
                  })
                }
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-slate-200 shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F294A]"
                title="View full photo"
              >
                <img
                  src={ticket.photoUrl}
                  alt={ticket.category}
                  className="w-full h-full object-cover"
                />
              </button>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                    {ticket.id}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {ticket.submittedAt.split(' ')[0]}
                  </span>
                </div>

                <h3 className="text-sm sm:text-base font-bold text-[#0F294A] leading-snug truncate">
                  {ticket.category}
                </h3>

                <p className="text-xs text-slate-500 truncate">{ticket.locationText}</p>

                {/* Unboxed semantic status + middot separator */}
                <div className="text-xs pt-0.5 truncate">
                  <span className={`font-semibold ${getStatusColor(ticket.status)}`}>
                    {ticket.status}
                  </span>
                  <span className="text-slate-300 mx-1.5">·</span>
                  <span className="text-slate-600">{ticket.districtName}</span>
                </div>

                <p className="text-xs text-slate-600 pt-1.5 border-t border-slate-100 line-clamp-2 leading-relaxed">
                  <span className="font-semibold text-slate-800">Office remark: </span>
                  {ticket.status === 'Resolved' && ticket.resolutionNote
                    ? ticket.resolutionNote
                    : ticket.remarks}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Clean Full Photo Preview Modal */}
      {previewPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setPreviewPhoto(null)}
        >
          <div
            className="max-w-3xl w-full bg-white rounded-2xl overflow-hidden border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <span className="font-mono text-xs font-semibold text-[#0F294A] truncate">
                {previewPhoto.title}
              </span>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                aria-label="Close photo preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="bg-slate-950 flex items-center justify-center">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.title}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
