export interface ServerCitizenAccount {
  id: string;
  fullName: string;
  phone: string;
  phoneDigits: string;
  email: string;
  emailNormalized: string;
  selfieUrl: string;
  passwordHash: string;
  verifiedAt: string;
}

export interface ServerOfficeAdminAccount {
  id: string;
  fullName: string;
  email: string;
  emailNormalized: string;
  passwordHash: string;
  regionScope: string;
  districtScope: string;
  claimedAt: string;
}

export interface ServerComplaintRecord {
  id: string;
  citizenId: string;
  regionId: string;
  districtId: string;
  districtName: string;
  autoDetectedDistrictName: string;
  isOverridden: boolean;
  category: string;
  severity: 'low' | 'medium' | 'high';
  locationText: string;
  municipality: string;
  lat: number;
  lng: number;
  mapX: number;
  mapY: number;
  description: string;
  status: 'Submitted' | 'Verified' | 'Crew Dispatched' | 'Resolved';
  submittedAt: string;
  slaHoursRemaining: number;
  photoUrl: string;
  citizen: {
    fullName: string;
    phone: string;
    email: string;
    selfieUrl: string;
  };
  remarks: string;
  resolutionNote: string;
}
