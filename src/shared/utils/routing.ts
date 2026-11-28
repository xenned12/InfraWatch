import { DPWH_DISTRICTS } from '../catalog/districts';
import { DistrictOffice, SeverityId } from '../types';

/**
 * Resolves the responsible DPWH District Engineering Office from a municipality
 * name, falling back to nearest GPS coordinates across the Philippines.
 */
export function resolveDistrictByLocation(
  municipality: string,
  lat: number | null = null,
  lng: number | null = null
): DistrictOffice {
  if (municipality) {
    const normalized = municipality.trim().toLowerCase();
    const exactMatch = DPWH_DISTRICTS.find((district) =>
      district.municipalities.some((m) => {
        const target = m.toLowerCase();
        return (
          normalized === target ||
          normalized.includes(target) ||
          target.includes(normalized)
        );
      })
    );
    if (exactMatch) return exactMatch;
  }

  if (typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng)) {
    let nearest = DPWH_DISTRICTS[0];
    let minDistance = Infinity;
    for (const district of DPWH_DISTRICTS) {
      const dist = Math.hypot(district.lat - lat, district.lng - lng);
      if (dist < minDistance) {
        minDistance = dist;
        nearest = district;
      }
    }
    return nearest;
  }

  return DPWH_DISTRICTS[0];
}

/**
 * Projects real Philippine latitude/longitude coordinates onto the 0–100 SVG
 * archipelago map viewport (clamped safely within visible bounds).
 */
export function projectPhilippinesLatLng(lat: number, lng: number): { mapX: number; mapY: number } {
  // Approximate Philippines bounding box mapped to our archipelago SVG geometry
  const minLat = 5.0;
  const maxLat = 19.5;
  const minLng = 117.0;
  const maxLng = 127.0;

  const normalizedX = ((lng - minLng) / (maxLng - minLng)) * 60 + 22;
  const normalizedY = ((maxLat - lat) / (maxLat - minLat)) * 84 + 8;

  return {
    mapX: Math.max(8, Math.min(92, Math.round(normalizedX * 10) / 10)),
    mapY: Math.max(8, Math.min(92, Math.round(normalizedY * 10) / 10))
  };
}

/**
 * Formats a Date into Philippine Standard Time (PHT) display string.
 */
export function formatPhtTimestamp(date: Date = new Date()): string {
  return `${date.toISOString().replace('T', ' ').slice(0, 19)} PHT`;
}

/**
 * Generates a standardized DPWH complaint ticket ID.
 */
export function generateTicketId(districtCode: string): string {
  const randomSeq = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  return `DPWH-${districtCode}-${year}-${randomSeq}`;
}

/**
 * Computes default SLA response target hours based on hazard severity.
 */
export function getSlaHoursForSeverity(severity: SeverityId): number {
  switch (severity) {
    case 'high':
      return 12;
    case 'medium':
      return 24;
    case 'low':
    default:
      return 48;
  }
}
