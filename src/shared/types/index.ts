export type PortalSystem = 'gateway' | 'citizen' | 'office';
export type CitizenTab = 'report' | 'tickets' | 'account';
export type IslandGroup = 'Luzon' | 'Visayas' | 'Mindanao';

export type SeverityId = 'low' | 'medium' | 'high';
export type TicketStatus = 'Submitted' | 'Verified' | 'Crew Dispatched' | 'Resolved';
export type TicketStatusFilter = 'ALL' | TicketStatus;
export type OfficeAuthMode = 'bootstrap' | 'claimed' | 'env';

export interface Region {
  id: string;
  code: string;
  name: string;
  island: IslandGroup;
  mapCenter: {
    x: number;
    y: number;
    zoom: number;
  };
}

export interface DistrictOffice {
  id: string;
  regionId: string;
  region: string;
  name: string;
  shortName: string;
  hq: string;
  code: string;
  lat: number;
  lng: number;
  municipalities: string[];
}

export interface SeverityOption {
  id: SeverityId;
  label: string;
  badgeBg: string;
}

export interface CitizenProfile {
  id?: string;
  fullName: string;
  phone: string;
  email: string;
  selfieUrl: string;
  verifiedAt?: string;
}

export interface OfficerProfile {
  id: string;
  fullName: string;
  email: string;
  regionScope: string;
  districtScope: string;
  roleTitle: string;
}

export interface GpsTelemetry {
  lat: number | null;
  lng: number | null;
  barangay: string;
  municipality: string;
  province: string;
  accuracyMeters?: number;
  source: 'Live GPS' | 'Manual Entry' | 'Unlocated';
}

export interface ComplaintTicket {
  id: string;
  citizenId?: string;
  regionId: string;
  districtId: string;
  districtName: string;
  autoDetectedDistrictName: string;
  isOverridden: boolean;
  category: string;
  severity: SeverityId;
  locationText: string;
  municipality: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  description: string;
  status: TicketStatus;
  submittedAt: string;
  slaHoursRemaining: number;
  photoUrl: string;
  citizen: CitizenProfile;
  remarks: string;
  resolutionNote: string;
  queuedOffline?: boolean;
}

export type TicketUpdates = Partial<
  Pick<ComplaintTicket, 'status' | 'remarks' | 'resolutionNote'>
>;

export interface SystemBannerMessage {
  type: 'success' | 'info' | 'warning';
  message: string;
}
