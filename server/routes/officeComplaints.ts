import { Router } from 'express';
import { requireRole, type AuthenticatedRequest } from '../auth.ts';
import { store } from '../store.ts';
import { isValidNonEmptyString, isValidTicketStatus } from '../validation.ts';

export const officeComplaintsRouter = Router();

officeComplaintsRouter.use(requireRole('office'));

function isWithinOfficerJurisdiction(
  regionScope: string | undefined,
  districtScope: string | undefined,
  complaintRegionId: string,
  complaintDistrictId: string
): boolean {
  if (!regionScope || regionScope === 'ALL') return true;
  if (complaintRegionId !== regionScope) return false;
  if (!districtScope || districtScope === 'ALL') return true;
  return complaintDistrictId === districtScope;
}

officeComplaintsRouter.get('/', (req: AuthenticatedRequest, res) => {
  const { regionScope, districtScope } = req.auth!;
  const scoped = store.complaints.filter((item) =>
    isWithinOfficerJurisdiction(regionScope, districtScope, item.regionId, item.districtId)
  );
  res.json({ complaints: scoped });
});

officeComplaintsRouter.patch('/:id', (req: AuthenticatedRequest, res) => {
  const ticketId = req.params.id;
  const ticket = store.complaints.find((item) => item.id === ticketId);
  if (!ticket) {
    res.status(404).json({ error: 'Complaint ticket not found.' });
    return;
  }

  const { regionScope, districtScope } = req.auth!;
  if (
    !isWithinOfficerJurisdiction(regionScope, districtScope, ticket.regionId, ticket.districtId)
  ) {
    res.status(403).json({ error: 'Ticket is outside your assigned DPWH jurisdiction.' });
    return;
  }

  const { status, remarks, resolutionNote } = req.body ?? {};
  if (status !== undefined && !isValidTicketStatus(status)) {
    res.status(400).json({ error: 'Invalid workflow status transition.' });
    return;
  }
  if (remarks !== undefined && (typeof remarks !== 'string' || remarks.length > 500)) {
    res.status(400).json({ error: 'Remarks must be 500 characters or fewer.' });
    return;
  }
  if (
    resolutionNote !== undefined &&
    (typeof resolutionNote !== 'string' || resolutionNote.length > 500)
  ) {
    res.status(400).json({ error: 'Resolution note must be 500 characters or fewer.' });
    return;
  }

  if (status) {
    ticket.status = status;
    if (status === 'Resolved') {
      ticket.slaHoursRemaining = 0;
    }
  }
  if (isValidNonEmptyString(remarks, 1, 500)) {
    ticket.remarks = remarks.trim();
  }
  if (typeof resolutionNote === 'string') {
    ticket.resolutionNote = resolutionNote.trim();
  }

  store.save();
  res.json({ complaint: ticket });
});
