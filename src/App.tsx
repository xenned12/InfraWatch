import { useEffect, useState } from 'react';
import { CitizenApp } from './apps/citizen/CitizenApp';
import { DomainGateway } from './apps/gateway/DomainGateway';
import { OfficeApp } from './apps/office/OfficeApp';
import { PortalSystem } from './shared/types';

function resolvePortalFromLocation(): PortalSystem {
  const buildTarget = ((import.meta.env.VITE_APP_TARGET as string | undefined) || '')
    .trim()
    .toLowerCase();

  // Dedicated Vercel / serverless project isolation via VITE_APP_TARGET
  if (buildTarget === 'citizen') return 'citizen';
  if (buildTarget === 'office') return 'office';

  const hostname = window.location.hostname.toLowerCase();
  const configuredCitizenDomain = (
    (import.meta.env.VITE_CITIZEN_DOMAIN as string | undefined) || ''
  )
    .trim()
    .toLowerCase();
  const configuredOfficeDomain = (
    (import.meta.env.VITE_OFFICE_DOMAIN as string | undefined) || ''
  )
    .trim()
    .toLowerCase();

  // Dedicated domain locking in multi-domain deployments
  if (
    (configuredCitizenDomain && hostname === configuredCitizenDomain) ||
    hostname.startsWith('citizen.') ||
    hostname.startsWith('report.')
  ) {
    return 'citizen';
  }
  if (
    (configuredOfficeDomain && hostname === configuredOfficeDomain) ||
    hostname.startsWith('office.') ||
    hostname.startsWith('monitor.') ||
    hostname.startsWith('admin.')
  ) {
    return 'office';
  }

  // Path-based system isolation when previewed under a single host
  const pathname = window.location.pathname.toLowerCase();
  if (pathname.startsWith('/citizen')) return 'citizen';
  if (pathname.startsWith('/office')) return 'office';

  return 'gateway';
}

export default function App() {
  const [portal, setPortal] = useState<PortalSystem>(() => resolvePortalFromLocation());

  useEffect(() => {
    const handlePopState = () => {
      setPortal(resolvePortalFromLocation());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToSystem = (target: Exclude<PortalSystem, 'gateway'>) => {
    const targetPath = target === 'citizen' ? '/citizen' : '/office';
    window.history.pushState({}, '', targetPath);
    setPortal(target);
  };

  if (portal === 'citizen') {
    return <CitizenApp />;
  }
  if (portal === 'office') {
    return <OfficeApp />;
  }
  return <DomainGateway onNavigate={navigateToSystem} />;
}
