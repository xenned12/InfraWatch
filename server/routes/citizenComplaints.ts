import { Router } from 'express';
import { requireRole, type AuthenticatedRequest } from '../auth.ts';
import { type ServerComplaintRecord } from '../types.ts';
import { store } from '../store.ts';
import {
  isValidNonEmptyString,
  isValidSafeImageDataUrl,
  isValidSeverity
} from '../validation.ts';

export const citizenComplaintsRouter = Router();

citizenComplaintsRouter.use(requireRole('citizen'));

citizenComplaintsRouter.get('/', (req: AuthenticatedRequest, res) => {
  const citizenId = req.auth!.sub;
  const ownComplaints = store.complaints.filter((item) => item.citizenId === citizenId);
  res.json({ complaints: ownComplaints });
});

citizenComplaintsRouter.post('/', (req: AuthenticatedRequest, res) => {
  const citizenId = req.auth!.sub;
  const account = store.citizensById.get(citizenId);
  if (!account) {
    res.status(401).json({ error: 'Citizen session not recognized. Please sign in again.' });
    return;
  }

  const body = req.body ?? {};
  const {
    id,
    regionId,
    districtId,
    districtName,
    autoDetectedDistrictName,
    isOverridden,
    category,
    severity,
    locationText,
    municipality,
    lat,
    lng,
    mapX,
    mapY,
    description,
    submittedAt,
    slaHoursRemaining,
    photoUrl,
    remarks
  } = body;

  if (
    !isValidNonEmptyString(id, 5, 64) ||
    !isValidNonEmptyString(regionId, 2, 16) ||
    !isValidNonEmptyString(districtId, 2, 32) ||
    !isValidNonEmptyString(districtName, 3, 160) ||
    !isValidNonEmptyString(autoDetectedDistrictName, 3, 160) ||
    !isValidNonEmptyString(category, 3, 100) ||
    !isValidSeverity(severity) ||
    !isValidNonEmptyString(locationText, 3, 200) ||
    !isValidNonEmptyString(municipality, 2, 100) ||
    !isValidNonEmptyString(description, 10, 1000) ||
    !isValidNonEmptyString(submittedAt, 8, 60) ||
    !isValidSafeImageDataUrl(photoUrl) ||
    typeof lat !== 'number' ||
    !Number.isFinite(lat) ||
    typeof lng !== 'number' ||
    !Number.isFinite(lng) ||
    typeof mapX !== 'number' ||
    !Number.isFinite(mapX) ||
    typeof mapY !== 'number' ||
    !Number.isFinite(mapY)
  ) {
    res.status(400).json({ error: 'Invalid or incomplete geo-tagged complaint payload.' });
    return;
  }

  const record: ServerComplaintRecord = {
    id: id.trim(),
    citizenId: account.id,
    regionId: regionId.trim(),
    districtId: districtId.trim(),
    districtName: districtName.trim(),
    autoDetectedDistrictName: autoDetectedDistrictName.trim(),
    isOverridden: Boolean(isOverridden),
    category: category.trim(),
    severity,
    locationText: locationText.trim(),
    municipality: municipality.trim(),
    lat,
    lng,
    mapX,
    mapY,
    description: description.trim(),
    status: 'Submitted',
    submittedAt: submittedAt.trim(),
    slaHoursRemaining:
      typeof slaHoursRemaining === 'number' && Number.isFinite(slaHoursRemaining)
        ? Math.max(0, Math.min(168, slaHoursRemaining))
        : 24,
    photoUrl,
    citizen: {
      fullName: account.fullName,
      phone: account.phone,
      email: account.email,
      selfieUrl: account.selfieUrl
    },
    remarks: isValidNonEmptyString(remarks, 1, 400)
      ? remarks.trim()
      : 'Submitted via Citizen Field Reporter PWA.',
    resolutionNote: ''
  };

  store.complaints.unshift(record);
  store.save();
  res.status(201).json({ complaint: record });
});
