import { useCallback, useEffect, useState } from 'react';
import {
  requireSupabase,
  resolveEvidenceUrls,
  supabase,
  uploadEvidenceDataUrl
} from '../../../shared/supabase/client';
import { ComplaintTicket } from '../../../shared/types';
import { normalizePHPhone } from '../../../shared/utils/validation';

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

async function mapRowsToTickets(rows: ComplaintRow[]): Promise<ComplaintTicket[]> {
  const urlCandidates: string[] = [];
  rows.forEach((r) => {
    urlCandidates.push(r.photo_url, r.citizen_selfie_url);
  });

  const signedMap = await resolveEvidenceUrls(urlCandidates);

  return rows.map((row) => ({
    id: row.id,
    citizenId: row.citizen_uid,
    regionId: row.region_id,
    districtId: row.district_id,
    districtName: row.district_name,
    autoDetectedDistrictName: row.auto_detected_district_name,
    isOverridden: Boolean(row.is_overridden),
    category: row.category,
    severity: row.severity,
    locationText: row.location_text,
    municipality: row.municipality,
    lat: Number(row.lat),
    lng: Number(row.lng),
    mapX: Number(row.map_x),
    mapY: Number(row.map_y),
    description: row.description,
    status: row.status,
    submittedAt: row.submitted_at,
    slaHoursRemaining: Number(row.sla_hours_remaining),
    photoUrl: signedMap.get(row.photo_url) || row.photo_url,
    citizen: {
      fullName: row.citizen_full_name,
      phone: row.citizen_phone,
      email: row.citizen_email,
      selfieUrl: signedMap.get(row.citizen_selfie_url) || row.citizen_selfie_url
    },
    remarks: row.remarks || '',
    resolutionNote: row.resolution_note || ''
  }));
}

/**
 * Real-time Supabase PostgreSQL + Storage hook for a verified citizen's complaints.
 */
export function useCitizenTickets(
  citizenUid: string | null,
  isKycComplete: boolean,
  rawSelfieRef: string
) {
  const [tickets, setTickets] = useState<ComplaintTicket[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshTickets = useCallback(async () => {
    if (!supabase || !citizenUid || !isKycComplete) {
      setTickets([]);
      return;
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('complaints')
        .select('*')
        .eq('citizen_uid', citizenUid)
        .order('created_at', { ascending: false });

      if (error) {
        throw new Error(error.message);
      }

      const mapped = await mapRowsToTickets((data || []) as ComplaintRow[]);
      setTickets(mapped);
    } catch (err) {
      console.error('Failed to load citizen tickets:', err);
    } finally {
      setIsLoading(false);
    }
  }, [citizenUid, isKycComplete]);

  useEffect(() => {
    const client = supabase;
    if (!client || !citizenUid || !isKycComplete) {
      setTickets([]);
      return;
    }

    void refreshTickets();

    const channel = client
      .channel(`citizen-complaints-${citizenUid}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'complaints',
          filter: `citizen_uid=eq.${citizenUid}`
        },
        () => {
          void refreshTickets();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [citizenUid, isKycComplete, refreshTickets]);

  const submitTicket = useCallback(
    async (ticket: ComplaintTicket): Promise<ComplaintTicket> => {
      const client = requireSupabase();
      const {
        data: { user }
      } = await client.auth.getUser();

      if (!user || !user.email || !citizenUid) {
        throw new Error('You must be signed in to submit a report.');
      }

      const cleanId = ticket.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
      const storedPhotoRef = await uploadEvidenceDataUrl(
        'complaints',
        user.id,
        cleanId,
        ticket.photoUrl
      );

      const selfieToStore = rawSelfieRef || ticket.citizen.selfieUrl;

      const { error } = await client.from('complaints').insert({
        id: cleanId,
        citizen_uid: user.id,
        region_id: ticket.regionId.trim().slice(0, 32),
        district_id: ticket.districtId.trim().slice(0, 64),
        district_name: ticket.districtName.trim().slice(0, 160),
        auto_detected_district_name: ticket.autoDetectedDistrictName.trim().slice(0, 160),
        is_overridden: Boolean(ticket.isOverridden),
        category: ticket.category.trim().slice(0, 140),
        severity: ticket.severity,
        location_text: ticket.locationText.trim().slice(0, 240),
        municipality: ticket.municipality.trim().slice(0, 120),
        lat: Number(ticket.lat),
        lng: Number(ticket.lng),
        map_x: Number(ticket.mapX),
        map_y: Number(ticket.mapY),
        description: ticket.description.trim().slice(0, 1500),
        status: 'Submitted',
        submitted_at: ticket.submittedAt.trim().slice(0, 64),
        sla_hours_remaining: Math.max(0, Math.min(720, Number(ticket.slaHoursRemaining) || 72)),
        photo_url: storedPhotoRef,
        citizen_full_name: ticket.citizen.fullName.trim().slice(0, 120),
        citizen_phone: normalizePHPhone(ticket.citizen.phone),
        citizen_email: user.email.trim().toLowerCase().slice(0, 160),
        citizen_selfie_url: selfieToStore,
        remarks: (ticket.remarks || '').trim().slice(0, 600),
        resolution_note: ''
      });

      if (error) {
        throw new Error(error.message || 'Unable to submit complaint report.');
      }

      const savedTicket: ComplaintTicket = {
        ...ticket,
        id: cleanId,
        citizenId: user.id,
        status: 'Submitted',
        resolutionNote: '',
        queuedOffline: false
      };

      setTickets((prev) => [savedTicket, ...prev.filter((t) => t.id !== cleanId)]);
      return savedTicket;
    },
    [citizenUid, rawSelfieRef]
  );

  return {
    tickets,
    isLoading,
    refreshTickets,
    submitTicket
  };
}
