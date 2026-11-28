import { ListChecks, Map, User } from 'lucide-react';

export type OfficeMobileTab = 'queue' | 'map' | 'officer';

interface OfficeBottomNavProps {
  activeTab: OfficeMobileTab;
  onSelectTab: (tab: OfficeMobileTab) => void;
  openCount: number;
}

export function OfficeBottomNav({
  activeTab,
  onSelectTab,
  openCount
}: OfficeBottomNavProps) {
  const items: Array<{
    id: OfficeMobileTab;
    label: string;
    icon: typeof ListChecks;
    badge?: number;
  }> = [
    {
      id: 'queue',
      label: 'Queue',
      icon: ListChecks,
      badge: openCount > 0 ? openCount : undefined
    },
    { id: 'map', label: 'GIS Map', icon: Map },
    { id: 'officer', label: 'Officer', icon: User }
  ];

  return (
    <nav
      aria-label="Mobile console navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
    >
      <div className="grid grid-cols-3 h-[60px] max-w-lg mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 relative transition-colors cursor-pointer ${
                isActive ? 'text-[#0F294A]' : 'text-slate-500 hover:text-slate-800'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="w-[21px] h-[21px]" strokeWidth={isActive ? 2.4 : 1.8} />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-3 min-w-[16px] h-4 px-1 rounded-full bg-[#D97706] text-white font-mono text-[10px] font-bold flex items-center justify-center">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span
                className={`text-[11px] tracking-tight ${
                  isActive ? 'font-bold text-[#0F294A]' : 'font-medium text-slate-500'
                }`}
              >
                {item.label}
              </span>
              {isActive && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2.5px] rounded-full bg-[#0F294A]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
