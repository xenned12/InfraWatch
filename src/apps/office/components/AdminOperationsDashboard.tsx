import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Download,
  LayoutDashboard,
  ListChecks,
  LogOut,
  MapPin,
  RefreshCw,
  ShieldCheck
} from 'lucide-react';
import { DPWH_DISTRICTS } from '../../../shared/catalog/districts';
import { DPWH_REGIONS } from '../../../shared/catalog/regions';
import {
  CitizenProfile,
  ComplaintTicket,
  OfficerProfile,
  SystemBannerMessage,
  TicketStatusFilter,
  TicketUpdates
} from '../../../shared/types';
import { exportComplaintsToCsv } from '../../../shared/utils/export';
import { ComplaintQueuePanel } from './ComplaintQueuePanel';
import { ImageLightboxModal } from './ImageLightboxModal';
import { KpiMetrics, KpiSummaryStrip } from './KpiSummaryStrip';
import { KycDossierModal } from './KycDossierModal';
import { OfficeBottomNav, OfficeMobileTab } from './OfficeBottomNav';
import { OfficeBrandMark } from './OfficeBrandMark';
import { OfficeHeader } from './OfficeHeader';
import { PhilippinesGisMap } from './PhilippinesGisMap';
import { TicketInspectorPanel } from './TicketInspectorPanel';

type DesktopView = 'console' | 'queue';

interface AdminOperationsDashboardProps {
  officer: OfficerProfile;
  complaints: ComplaintTicket[];
  isLoading: boolean;
  banner: SystemBannerMessage | null;
  onDismissBanner: () => void;
  onRefresh: () => void;
  onUpdateTicket: (ticketId: string, updates: TicketUpdates) => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'OF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminOperationsDashboard({
  officer,
  complaints,
  isLoading,
  banner,
  onDismissBanner,
  onRefresh,
  onUpdateTicket,
  onLogout
}: AdminOperationsDashboardProps) {
  const isRegionLocked = officer.regionScope !== 'ALL';
  const isDistrictLocked = officer.districtScope !== 'ALL';

  const [desktopView, setDesktopView] = useState<DesktopView>('console');
  const [mobileTab, setMobileTab] = useState<OfficeMobileTab>('queue');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const [selectedRegionFilter, setSelectedRegionFilter] = useState(officer.regionScope || 'ALL');
  const [selectedDistrictFilter, setSelectedDistrictFilter] = useState(
    officer.districtScope || 'ALL'
  );
  const [statusFilter, setStatusFilter] = useState<TicketStatusFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    complaints[0]?.id ?? null
  );
  const [kycModalCitizen, setKycModalCitizen] = useState<CitizenProfile | null>(null);
  const [lightboxTicket, setLightboxTicket] = useState<ComplaintTicket | null>(null);

  const availableDistrictsInRegion = useMemo(() => {
    if (selectedRegionFilter === 'ALL') return DPWH_DISTRICTS;
    return DPWH_DISTRICTS.filter((d) => d.regionId === selectedRegionFilter);
  }, [selectedRegionFilter]);

  const handleRegionFilterChange = (newRegionId: string) => {
    if (isRegionLocked) return;
    setSelectedRegionFilter(newRegionId);
    setSelectedDistrictFilter('ALL');
  };

  const filteredComplaints = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return complaints.filter((item) => {
      const matchesRegion =
        selectedRegionFilter === 'ALL' || item.regionId === selectedRegionFilter;
      const matchesDistrict =
        selectedDistrictFilter === 'ALL' || item.districtId === selectedDistrictFilter;
      const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchesSearch =
        !q ||
        item.id.toLowerCase().includes(q) ||
        item.locationText.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.districtName.toLowerCase().includes(q) ||
        item.citizen.fullName.toLowerCase().includes(q);
      return matchesRegion && matchesDistrict && matchesStatus && matchesSearch;
    });
  }, [complaints, selectedRegionFilter, selectedDistrictFilter, statusFilter, searchQuery]);

  const activeTicket = useMemo(() => {
    return (
      filteredComplaints.find((c) => c.id === selectedTicketId) ||
      filteredComplaints[0] ||
      null
    );
  }, [filteredComplaints, selectedTicketId]);

  const kpiMetrics: KpiMetrics = useMemo(() => {
    const scoped = complaints.filter((c) => {
      const regOk = selectedRegionFilter === 'ALL' || c.regionId === selectedRegionFilter;
      const deoOk = selectedDistrictFilter === 'ALL' || c.districtId === selectedDistrictFilter;
      return regOk && deoOk;
    });

    return {
      open: scoped.filter((c) => c.status === 'Submitted' || c.status === 'Verified').length,
      critical: scoped.filter((c) => c.severity === 'high' && c.status !== 'Resolved').length,
      dispatched: scoped.filter((c) => c.status === 'Crew Dispatched').length,
      resolved: scoped.filter((c) => c.status === 'Resolved').length
    };
  }, [complaints, selectedRegionFilter, selectedDistrictFilter]);

  const scopeLabel = useMemo(() => {
    if (selectedDistrictFilter !== 'ALL') {
      const dist = DPWH_DISTRICTS.find((d) => d.id === selectedDistrictFilter);
      return dist?.name || selectedDistrictFilter;
    }
    if (selectedRegionFilter !== 'ALL') {
      const reg = DPWH_REGIONS.find((r) => r.id === selectedRegionFilter);
      return reg?.name || selectedRegionFilter;
    }
    return 'Central Office (All 17 Regions)';
  }, [selectedRegionFilter, selectedDistrictFilter]);

  const mobileTitle =
    mobileTab === 'map'
      ? 'Philippines GIS Map'
      : mobileTab === 'officer'
        ? 'Officer Account'
        : 'Office Monitor';

  const handleMobileSelectTicket = (ticketId: string) => {
    setSelectedTicketId(ticketId);
    setMobileInspectorOpen(true);
  };

  const handleExportCsv = () => {
    exportComplaintsToCsv(filteredComplaints, selectedRegionFilter);
  };

  return (
    <div className="flex-1 flex min-h-screen bg-[#F8FAFC]">
      {/* Desktop Left Navigation Sidebar (>= lg) */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-white border-r border-slate-200 flex-col sticky top-0 h-screen">
        {/* Brand */}
        <div className="h-16 px-5 border-b border-slate-100 flex items-center gap-3">
          <OfficeBrandMark size="md" />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#0F294A] leading-tight truncate">
              DPWH Office Monitor
            </div>
            <div className="text-[11px] font-medium text-slate-500 truncate">
              Infra-Watch Dispatch
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 p-3 space-y-1" aria-label="Office console navigation">
          <button
            type="button"
            onClick={() => setDesktopView('console')}
            className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors cursor-pointer ${
              desktopView === 'console'
                ? 'bg-[#0F294A] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
            }`}
          >
            <LayoutDashboard className="w-4 h-4 shrink-0" />
            <span>Operations Console</span>
          </button>

          <button
            type="button"
            onClick={() => setDesktopView('queue')}
            className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between gap-2 text-sm font-semibold transition-colors cursor-pointer ${
              desktopView === 'queue'
                ? 'bg-[#0F294A] text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F294A]'
            }`}
          >
            <span className="flex items-center gap-3">
              <ListChecks className="w-4 h-4 shrink-0" />
              <span>Ticket Queue</span>
            </span>
            <span
              className={`font-mono text-xs tabular-nums ${
                desktopView === 'queue' ? 'text-amber-300' : 'text-slate-400'
              }`}
            >
              {filteredComplaints.length}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 hover:text-[#0F294A] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Export CSV</span>
          </button>
        </nav>

        {/* Bottom Officer Profile & Logout */}
        <div className="p-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <div className="w-9 h-9 rounded-xl bg-[#0F294A] text-white font-bold text-xs flex items-center justify-center shrink-0">
              {getInitials(officer.fullName)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#0F294A] truncate">{officer.fullName}</div>
              <div className="text-[11px] text-slate-500 truncate">{officer.roleTitle}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-slate-700 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Right Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile App Header + Shared Dismissible Banner */}
        <OfficeHeader
          isAuthenticated
          title={mobileTitle}
          isLoading={isLoading}
          showFiltersToggle={mobileTab !== 'officer'}
          filtersOpen={mobileFiltersOpen}
          onToggleFilters={() => setMobileFiltersOpen((prev) => !prev)}
          onRefresh={onRefresh}
          banner={banner}
          onDismissBanner={onDismissBanner}
        />

        {/* Mobile Collapsible Jurisdiction Filter Drawer (< lg) */}
        {mobileFiltersOpen && mobileTab !== 'officer' && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                Regional Office Scope
              </label>
              <select
                value={selectedRegionFilter}
                disabled={isRegionLocked}
                onChange={(e) => handleRegionFilterChange(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:bg-white focus:border-[#0F294A] focus:outline-none disabled:opacity-65"
              >
                <option value="ALL">Central Office (All 17 Regions)</option>
                {DPWH_REGIONS.map((reg) => (
                  <option key={reg.id} value={reg.id}>
                    {reg.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                District Engineering Office (DEO)
              </label>
              <select
                value={selectedDistrictFilter}
                disabled={isDistrictLocked}
                onChange={(e) => setSelectedDistrictFilter(e.target.value)}
                className="w-full h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:bg-white focus:border-[#0F294A] focus:outline-none disabled:opacity-65"
              >
                <option value="ALL">
                  {selectedRegionFilter === 'ALL'
                    ? 'All District Engineering Offices'
                    : `All DEOs in ${selectedRegionFilter}`}
                </option>
                {availableDistrictsInRegion.map((dist) => (
                  <option key={dist.id} value={dist.id}>
                    {dist.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Desktop Top Control Bar (>= lg) */}
        <header className="hidden lg:flex h-16 px-6 bg-white border-b border-slate-200 items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-[#0F294A] tracking-tight truncate">
              {desktopView === 'console'
                ? 'Operations & Dispatch Console'
                : 'Ticket Queue & Field Triage'}
            </h1>
            <p className="text-xs text-slate-500 truncate">{scopeLabel}</p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <select
              aria-label="Regional Office Scope"
              value={selectedRegionFilter}
              disabled={isRegionLocked}
              onChange={(e) => handleRegionFilterChange(e.target.value)}
              className="h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:bg-white focus:border-[#0F294A] focus:outline-none w-52 disabled:opacity-65"
            >
              <option value="ALL">Central Office (All 17 Regions)</option>
              {DPWH_REGIONS.map((reg) => (
                <option key={reg.id} value={reg.id}>
                  {reg.name}
                </option>
              ))}
            </select>

            <select
              aria-label="District Engineering Office Scope"
              value={selectedDistrictFilter}
              disabled={isDistrictLocked}
              onChange={(e) => setSelectedDistrictFilter(e.target.value)}
              className="h-10 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-[#0F172A] focus:bg-white focus:border-[#0F294A] focus:outline-none w-56 disabled:opacity-65"
            >
              <option value="ALL">
                {selectedRegionFilter === 'ALL'
                  ? 'All DEOs Nationwide'
                  : `All DEOs in ${selectedRegionFilter}`}
              </option>
              {availableDistrictsInRegion.map((dist) => (
                <option key={dist.id} value={dist.id}>
                  {dist.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={onRefresh}
              disabled={isLoading}
              className="h-10 px-3.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[#0F294A] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              title="Sync incoming citizen reports"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Container */}
        <div className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 py-4 sm:py-5 pb-24 lg:pb-6 space-y-4 sm:space-y-5">
          {/* Desktop Workspace (>= lg) */}
          <div className="hidden lg:block space-y-5">
            <KpiSummaryStrip metrics={kpiMetrics} />

            {desktopView === 'console' ? (
              <div className="grid grid-cols-12 gap-5 items-start">
                <div className="col-span-5 xl:col-span-3">
                  <ComplaintQueuePanel
                    complaints={filteredComplaints}
                    selectedTicketId={activeTicket?.id ?? null}
                    onSelectTicket={setSelectedTicketId}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    onInspectCitizen={setKycModalCitizen}
                    onZoomPhoto={setLightboxTicket}
                  />
                </div>

                <div className="col-span-7 xl:col-span-5">
                  <PhilippinesGisMap
                    complaints={filteredComplaints}
                    selectedTicketId={activeTicket?.id ?? null}
                    onSelectTicket={setSelectedTicketId}
                    heightClassName="h-[520px] xl:h-[632px]"
                  />
                </div>

                <div className="col-span-12 xl:col-span-4">
                  {activeTicket ? (
                    <TicketInspectorPanel
                      ticket={activeTicket}
                      onInspectCitizen={setKycModalCitizen}
                      onZoomPhoto={setLightboxTicket}
                      onUpdateTicket={onUpdateTicket}
                    />
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                      <div className="text-sm font-bold text-[#0F294A]">
                        No Active Ticket Selected
                      </div>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                        {complaints.length === 0
                          ? 'Verified complaints submitted from the Citizen Field Reporter PWA will appear here after syncing.'
                          : 'Adjust your region, district, or status filters to inspect and dispatch a ticket.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 gap-5 items-start">
                <div className="col-span-7">
                  <ComplaintQueuePanel
                    complaints={filteredComplaints}
                    selectedTicketId={activeTicket?.id ?? null}
                    onSelectTicket={setSelectedTicketId}
                    searchQuery={searchQuery}
                    onSearchChange={setSearchQuery}
                    statusFilter={statusFilter}
                    onStatusFilterChange={setStatusFilter}
                    onInspectCitizen={setKycModalCitizen}
                    onZoomPhoto={setLightboxTicket}
                    maxHeightClassName="lg:max-h-[700px]"
                  />
                </div>

                <div className="col-span-5">
                  {activeTicket ? (
                    <TicketInspectorPanel
                      ticket={activeTicket}
                      onInspectCitizen={setKycModalCitizen}
                      onZoomPhoto={setLightboxTicket}
                      onUpdateTicket={onUpdateTicket}
                    />
                  ) : (
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                      <div className="text-sm font-bold text-[#0F294A]">
                        No Active Ticket Selected
                      </div>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Select a ticket from the queue to inspect evidence and update dispatch
                        status.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Mobile / Tablet Native App Workspace (< lg) */}
          <div className="lg:hidden space-y-4">
            {mobileTab === 'queue' && (
              <>
                <KpiSummaryStrip metrics={kpiMetrics} />
                <ComplaintQueuePanel
                  complaints={filteredComplaints}
                  selectedTicketId={activeTicket?.id ?? null}
                  onSelectTicket={handleMobileSelectTicket}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  statusFilter={statusFilter}
                  onStatusFilterChange={setStatusFilter}
                  onInspectCitizen={setKycModalCitizen}
                  onZoomPhoto={setLightboxTicket}
                  maxHeightClassName="max-h-none"
                  showMobileChevron
                />
              </>
            )}

            {mobileTab === 'map' && (
              <div className="space-y-3">
                <PhilippinesGisMap
                  complaints={filteredComplaints}
                  selectedTicketId={activeTicket?.id ?? null}
                  onSelectTicket={setSelectedTicketId}
                  heightClassName="h-[calc(100dvh-285px)] min-h-[340px]"
                />

                {activeTicket && (
                  <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex items-center gap-3">
                    <img
                      src={activeTicket.photoUrl}
                      alt={activeTicket.category}
                      className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[11px] font-bold text-[#0F294A]">
                        {activeTicket.id}
                      </div>
                      <div className="text-sm font-bold text-[#0F172A] truncate">
                        {activeTicket.category}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span className="truncate">{activeTicket.locationText}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMobileInspectorOpen(true)}
                      className="h-10 px-3 rounded-xl bg-[#0F294A] text-white text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>Inspect</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            )}

            {mobileTab === 'officer' && (
              <div className="space-y-4">
                <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-[#0F294A] text-white font-bold text-base flex items-center justify-center shrink-0">
                      {getInitials(officer.fullName)}
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-[#0F294A] truncate">
                        {officer.fullName}
                      </h2>
                      <p className="text-xs text-slate-500 truncate">{officer.roleTitle}</p>
                    </div>
                  </div>

                  <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Jurisdiction Scope</span>
                      <span className="font-semibold text-[#0F172A] text-right">{scopeLabel}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Session Security</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Verified Officer
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="w-full h-12 rounded-xl bg-[#0F294A] hover:bg-[#163B6B] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>Export Scoped Reports (CSV)</span>
                    </button>

                    <button
                      type="button"
                      onClick={onLogout}
                      className="w-full h-12 rounded-xl bg-white hover:bg-red-50 border border-slate-200 hover:border-red-200 text-red-700 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out of Console</span>
                    </button>
                  </div>
                </div>

                <KpiSummaryStrip metrics={kpiMetrics} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar (< lg) */}
      <OfficeBottomNav
        activeTab={mobileTab}
        onSelectTab={(tab) => {
          setMobileTab(tab);
          if (tab === 'officer') setMobileFiltersOpen(false);
        }}
        openCount={kpiMetrics.open}
      />

      {/* Mobile Slide-Up Ticket Inspector Sheet (< lg) */}
      {mobileInspectorOpen && activeTicket && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end justify-center"
          onClick={() => setMobileInspectorOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`Inspect ticket ${activeTicket.id}`}
        >
          <div
            className="w-full max-w-xl max-h-[92dvh] overflow-y-auto bg-[#F8FAFC] rounded-t-3xl p-3 pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 bg-slate-300 rounded-full mx-auto mb-2.5" />
            <TicketInspectorPanel
              ticket={activeTicket}
              onInspectCitizen={setKycModalCitizen}
              onZoomPhoto={setLightboxTicket}
              onUpdateTicket={(id, updates) => {
                onUpdateTicket(id, updates);
                setMobileInspectorOpen(false);
              }}
              onClose={() => setMobileInspectorOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Shared Modals */}
      <KycDossierModal citizen={kycModalCitizen} onClose={() => setKycModalCitizen(null)} />
      <ImageLightboxModal ticket={lightboxTicket} onClose={() => setLightboxTicket(null)} />
    </div>
  );
}
