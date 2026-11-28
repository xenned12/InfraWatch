import { useCallback, useEffect, useState } from 'react';
import { requireSupabase, resolveEvidenceUrls, supabase } from '../../../shared/supabase/client';
import { ComplaintTicket, OfficerProfile, TicketUpdates } from '../../../shared/types';

interface ComplaintRow {
  id: string;
  citizen_uid: string;
  region_id: string;
  district_id: string;
  district_name: string;
  auto_detected_district_name: string;
  is_overridden: boolean;
  category: string;
  severity: ComplaintTicket['severity'];
  location_text: string;
  municipality: string;
  lat: number;
  lng: number;
  map_x: number;
  map_y: number;
  description: string;
  status: ComplaintTicket['status'];
  submitted_at: string;
  sla_hours_remaining: number;
  photo_url: string;
  citizen_full_name: string;
  citizen_phone: string;
  citizen_email: string;
  citizen_selfie_url: string;
  remarks: string;
  resolution_note: string;
}

function mapRowToComplaint(
  row: ComplaintRow,
  resolvedUrls: Map<string, string>
): ComplaintTicket {
  return {
    id: String(row.id || ''),
    citizenId: String(row.citizen_uid || ''),
    regionId: String(row.region_id || ''),
    districtId: String(row.district_id || ''),
    districtName: String(row.district_name || ''),
    autoDetectedDistrictName: String(row.auto_detected_district_name || ''),
    isOverridden: Boolean(row.is_overridden),
    category: String(row.category || ''),
    severity: (row.severity || 'low') as ComplaintTicket['severity'],
    locationText: String(row.location_text || ''),
    municipality: String(row.municipality || ''),
    lat: Number(row.lat || 0),
    lng: Number(row.lng || 0),
    mapX: Number(row.map_x || 0),
    mapY: Number(row.map_y || 0),
    description: String(row.description || ''),
    status: (row.status || 'Submitted') as ComplaintTicket['status'],
    submittedAt: String(row.submitted_at || ''),
    slaHoursRemaining: Number(row.sla_hours_remaining ?? 72),
    photoUrl: resolvedUrls.get(row.photo_url) || String(row.photo_url || ''),
    citizen: {
      fullName: String(row.citizen_full_name || ''),
      phone: String(row.citizen_phone || ''),
      email: String(row.citizen_email || ''),
      selfieUrl: resolvedUrls.get(row.citizen_selfie_url) || String(row.citizen_selfie_url || '')
    },
    remarks: String(row.remarks || ''),
    resolutionNote: String(row.resolution_note || '')
  };
}

/**
 * Real-time Supabase PostgreSQL listener and dispatch mutation hook for authorized DPWH Officers.
 */
export function useOfficeComplaints(officer: OfficerProfile | null) {
  const [complaints, setComplaints] = useState<ComplaintTicket[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchScopedComplaints = useCallback(async (activeOfficer: OfficerProfile) => {
    const client = requireSupabase();
    let query = client
      .from('complaints')
      .select(
        'id, citizen_uid, region_id, district_id, district_name, auto_detected_district_name, is_overridden, category, severity, location_text, municipality, lat, lng, map_x, map_y, description, status, submitted_at, sla_hours_remaining, photo_url, citizen_full_name, citizen_phone, citizen_email, citizen_selfie_url, remarks, resolution_note'
      )
      .order('created_at', { ascending: false });

    if (activeOfficer.districtScope && activeOfficer.districtScope !== 'ALL') {
      query = query.eq('district_id', activeOfficer.districtScope);
    } else if (activeOfficer.regionScope && activeOfficer.regionScope !== 'ALL') {
      query = query.eq('region_id', activeOfficer.regionScope);
    }

    const { data, error } = await query;
    if (error) {
      throw new Error(error.message || 'Unable to load complaints from Supabase.');
    }

    const rows = (data ?? []) as ComplaintRow[];
    const urlRefs = rows.flatMap((r) => [r.photo_url, r.citizen_selfie_url]).filter(Boolean);
    const resolvedUrls = await resolveEvidenceUrls(urlRefs);
    return rows.map((row) => mapRowToComplaint(row, resolvedUrls));
  }, []);

  const refreshComplaints = useCallback(async () => {
    if (!officer || !supabase) {
      setComplaints([]);
      return;
    }

    setIsLoading(true);
    try {
      const next = await fetchScopedComplaints(officer);
      setComplaints(next);
    } catch (err) {
      console.error('Failed to load office complaints:', err);
    } finally {
      setIsLoading(false);
    }
  }, [officer, fetchScopedComplaints]);

  useEffect(() => {
    const client = supabase;
    if (!officer || !client) {
      setComplaints([]);
      setIsLoading(false);
      return;
    }

    void refreshComplaints();

    const channel = client
      .channel(`office-complaints-${officer.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'complaints'
        },
        () => {
          void refreshComplaints();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [officer, refreshComplaints]);

  const updateComplaint = useCallback(
    async (ticketId: string, updates: TicketUpdates): Promise<ComplaintTicket> => {
      if (!officer) {
        throw new Error('Office authentication required.');
      }

      const client = requireSupabase();
      const existing = complaints.find((c) => c.id === ticketId);
      const nextStatus = updates.status ?? existing?.status ?? 'Submitted';
      const nextRemarks = (updates.remarks ?? existing?.remarks ?? '').trim().slice(0, 600);
      const nextResolution = (updates.resolutionNote ?? existing?.resolutionNote ?? '')
        .trim()
        .slice(0, 600);

      const { error } = await client
        .from('complaints')
        .update({
          status: nextStatus,
          remarks: nextRemarks,
          resolution_note: nextResolution
        })
        .eq('id', ticketId);

      if (error) {
        throw new Error(error.message || `Failed to update ticket ${ticketId}.`);
      }

      const merged: ComplaintTicket = existing
        ? {
            ...existing,
            status: nextStatus,
            remarks: nextRemarks,
            resolutionNote: nextResolution
          }
        : {
            id: ticketId,
            regionId: '',
            districtId: '',
            districtName: '',
            autoDetectedDistrictName: '',
            isOverridden: false,
            category: '',
            severity: 'low',
            locationText: '',
            municipality: '',
            lat: 0,
            lng: 0,
            mapX: 0,
            mapY: 0,
            description: '',
            status: nextStatus,
            submittedAt: '',
            slaHoursRemaining: 0,
            photoUrl: '',
            citizen: { fullName: '', phone: '', email: '', selfieUrl: '' },
            remarks: nextRemarks,
            resolutionNote: nextResolution
          };

      setComplaints((prev) => prev.map((c) => (c.id === ticketId ? merged : c)));
      return merged;
    },
    [officer, complaints]
  );

  const activeCount = complaints.filter((c) => c.status !== 'Resolved').length;

  return {
    complaints,
    activeCount,
    isLoading,
    refreshComplaints,
    updateComplaint
  };
}
