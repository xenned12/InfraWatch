import { ArrowRight, ExternalLink, Lock, Monitor, ShieldCheck, Smartphone } from 'lucide-react';
import { PortalSystem } from '../../shared/types';

interface DomainGatewayProps {
  onNavigate: (system: Exclude<PortalSystem, 'gateway'>) => void;
}

export function DomainGateway({ onNavigate }: DomainGatewayProps) {
  const configuredCitizenDomain = (
    (import.meta.env.VITE_CITIZEN_DOMAIN as string | undefined) || ''
  ).trim();
  const configuredOfficeDomain = (
    (import.meta.env.VITE_OFFICE_DOMAIN as string | undefined) || ''
  ).trim();

  const citizenHref = configuredCitizenDomain ? `https://${configuredCitizenDomain}` : '/citizen';
  const officeHref = configuredOfficeDomain ? `https://${configuredOfficeDomain}` : '/office';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] font-sans flex flex-col">
      <header className="bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#0F294A] text-white flex items-center justify-center font-mono font-bold text-sm rounded-xl">
              DPWH
            </div>
            <div>
              <div className="font-bold text-sm sm:text-base tracking-tight text-[#0F294A]">
                DPWH Infra-Watch PH
              </div>
              <p className="text-xs text-slate-500">
                Two isolated systems — host-locked when deployed to separate domains
              </p>
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="max-w-[1040px] w-full space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#0F294A]">
              Select a System Portal
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              This preview host shows both portals for testing. When mapped to two custom domains
              (or deployed as two services with <code className="font-mono text-xs">CITIZEN_DOMAIN</code>{' '}
              and <code className="font-mono text-xs">OFFICE_DOMAIN</code>), each domain serves only
              its own application at <code className="font-mono text-xs">/</code> and blocks the other
              system&apos;s routes and APIs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* System 1: Citizen Field Reporter PWA */}
            <section className="bg-white border border-slate-200 rounded-2xl flex flex-col justify-between">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-[#0F294A] text-white flex items-center justify-center">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-[#0F294A]">
                    {configuredCitizenDomain || 'report.<your-domain>'}
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    Citizen Field Reporter PWA
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Responsive desktop and mobile-app PWA for motorists and residents. Includes
                    citizen sign-in, live selfie KYC registration, geo-tagged photo evidence,
                    automatic DEO routing, and offline queuing.
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Serves standalone at / on the Citizen domain</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Blocks Office UI &amp; Office API routes (404)</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 pt-0 space-y-2">
                {configuredCitizenDomain ? (
                  <a
                    href={citizenHref}
                    className="w-full h-11 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <span>Open {configuredCitizenDomain}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('citizen')}
                      className="w-full h-11 rounded-xl bg-[#0F294A] hover:bg-[#173863] text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Open Citizen Field Reporter</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <a
                      href="/citizen"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-10 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[#0F294A] text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open in Standalone Browser Tab (for PWA Install)</span>
                    </a>
                  </>
                )}
              </div>
            </section>

            {/* System 2: DPWH Office Monitor Console */}
            <section className="bg-white border border-slate-200 rounded-2xl flex flex-col justify-between">
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-11 h-11 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center">
                    <Monitor className="w-5 h-5" />
                  </div>
                  <span className="font-mono text-xs font-semibold text-slate-700">
                    {configuredOfficeDomain || 'office.<your-domain>'}
                  </span>
                </div>

                <div>
                  <h2 className="text-lg font-bold text-[#0F294A]">
                    DPWH Office Monitor Console
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Restricted internal operations console for Central, Regional, and District
                    Engineering Offices with officer login/logout, Leaflet GIS mapping, evidence
                    photo zoom, dispatch remarks, and CSV export.
                  </p>
                </div>

                <ul className="space-y-1.5 text-xs text-slate-600">
                  <li className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Serves standalone at / on the Office domain</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Blocks Citizen UI &amp; Citizen API routes (404)</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 pt-0 space-y-2">
                {configuredOfficeDomain ? (
                  <a
                    href={officeHref}
                    className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2"
                  >
                    <span>Open {configuredOfficeDomain}</span>
                    <ArrowRight className="w-4 h-4" />
                  </a>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onNavigate('office')}
                      className="w-full h-11 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <span>Open DPWH Office Monitor</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <a
                      href="/office"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-10 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-800 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Office Console in Separate Tab</span>
                    </a>
                  </>
                )}
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
