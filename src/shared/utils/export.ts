import { ComplaintTicket } from '../types';

function escapeCsvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

/**
 * Exports a filtered set of DPWH complaints to a downloadable CSV spreadsheet.
 */
export function exportComplaintsToCsv(
  complaints: ComplaintTicket[],
  scopeLabel: string
): void {
  const headers = [
    'Ticket ID',
    'Region',
    'District Engineering Office',
    'Category',
    'Severity',
    'Location',
    'Latitude',
    'Longitude',
    'Status',
    'Submitted At',
    'Complainant Name',
    'Complainant Phone',
    'Remarks'
  ];

  const rows = complaints.map((c) => [
    c.id,
    c.regionId,
    escapeCsvCell(c.districtName),
    escapeCsvCell(c.category),
    c.severity.toUpperCase(),
    escapeCsvCell(c.locationText),
    c.lat.toFixed(6),
    c.lng.toFixed(6),
    c.status,
    escapeCsvCell(c.submittedAt),
    escapeCsvCell(c.citizen.fullName),
    escapeCsvCell(c.citizen.phone),
    escapeCsvCell(c.remarks || '')
  ]);

  const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `DPWH_Complaints_${scopeLabel}_${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Downloads the geo-watermarked evidence JPG for a complaint ticket.
 */
export function downloadEvidenceImage(ticket: ComplaintTicket | null): void {
  if (!ticket?.photoUrl) return;
  const link = document.createElement('a');
  link.href = ticket.photoUrl;
  link.download = `${ticket.id}_GEO_EVIDENCE.jpg`;
  link.click();
}
