import { TicketStatus } from '../types';

const STATUS_STYLES: Record<TicketStatus, string> = {
  Submitted: 'bg-red-50 text-red-800 border-red-300',
  Verified: 'bg-blue-50 text-[#1E3A8A] border-blue-300',
  'Crew Dispatched': 'bg-amber-50 text-amber-900 border-amber-400',
  Resolved: 'bg-emerald-50 text-emerald-800 border-emerald-300'
};

interface StatusBadgeProps {
  status: TicketStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={`font-mono text-[10px] font-bold uppercase px-2 py-0.5 border ${
        STATUS_STYLES[status] || STATUS_STYLES.Submitted
      }`}
    >
      {status}
    </span>
  );
}
