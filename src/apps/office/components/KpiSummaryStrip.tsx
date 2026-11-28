export interface KpiMetrics {
  open: number;
  critical: number;
  dispatched: number;
  resolved: number;
}

interface KpiSummaryStripProps {
  metrics: KpiMetrics;
}

export function KpiSummaryStrip({ metrics }: KpiSummaryStripProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl grid grid-cols-4 divide-x divide-slate-200">
      <div className="px-3 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:gap-2 items-center text-center sm:text-left">
        <span className="font-mono text-lg sm:text-2xl font-bold text-[#0F294A] tabular-nums">
          {metrics.open}
        </span>
        <span className="text-[11px] sm:text-sm font-medium text-slate-500">Open</span>
      </div>

      <div className="px-3 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:gap-2 items-center text-center sm:text-left">
        <span className="font-mono text-lg sm:text-2xl font-bold text-red-600 tabular-nums">
          {metrics.critical}
        </span>
        <span className="text-[11px] sm:text-sm font-medium text-red-600/90">Critical</span>
      </div>

      <div className="px-3 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:gap-2 items-center text-center sm:text-left">
        <span className="font-mono text-lg sm:text-2xl font-bold text-[#D97706] tabular-nums">
          {metrics.dispatched}
        </span>
        <span className="text-[11px] sm:text-sm font-medium text-slate-600">Dispatched</span>
      </div>

      <div className="px-3 py-3 sm:px-5 sm:py-3.5 flex flex-col sm:flex-row sm:items-baseline sm:gap-2 items-center text-center sm:text-left">
        <span className="font-mono text-lg sm:text-2xl font-bold text-emerald-700 tabular-nums">
          {metrics.resolved}
        </span>
        <span className="text-[11px] sm:text-sm font-medium text-slate-500">Resolved</span>
      </div>
    </div>
  );
}
