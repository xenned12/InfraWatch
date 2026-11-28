import React, { useState, useRef, useMemo, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building,
  Building2,
  Camera,
  Check,
  ChevronDown,
  Lightbulb,
  MapPin,
  MoreHorizontal,
  Mountain,
  RefreshCw,
  Search,
  Signpost,
  SlidersHorizontal,
  TreePine,
  Upload,
  Waves,
  Zap
} from 'lucide-react';
import { DPWH_DISTRICTS } from '../../../shared/catalog/districts';
import {
  DEFECT_CATEGORY_ITEMS,
  DefectIconKey,
  SEVERITY_OPTIONS
} from '../../../shared/catalog/presets';
import { DPWH_REGIONS } from '../../../shared/catalog/regions';
import { CitizenProfile, ComplaintTicket, GpsTelemetry, SeverityId } from '../../../shared/types';
import { apiRequest } from '../../../shared/utils/api';
import {
  formatPhtTimestamp,
  generateTicketId,
  getSlaHoursForSeverity,
  projectPhilippinesLatLng,
  resolveDistrictByLocation
} from '../../../shared/utils/routing';
import {
  applyWatermarkToImageUrl,
  burnTelemetryWatermark,
  encodeBoundedJpeg,
  MAX_PHOTO_DATA_URL_LENGTH,
  readImageFileAsDataUrl
} from '../../../shared/utils/watermark';
import { useCamera } from '../hooks/useCamera';
import { SubmissionReceipt } from './SubmissionReceipt';

interface CitizenIncidentReporterProps {
  citizen: CitizenProfile;
  isOffline: boolean;
  onQueueOffline: (ticket: ComplaintTicket) => void;
  onSubmitOnline: (ticket: ComplaintTicket) => Promise<ComplaintTicket>;
  onViewTickets: () => void;
}

interface ReverseGeocodeResponse {
  barangay: string;
  municipality: string;
  province: string;
  displayName: string;
}

function DefectTileIcon({ iconKey, active }: { iconKey: DefectIconKey; active: boolean }) {
  const cls = `w-5 h-5 shrink-0 ${active ? 'text-[#0F294A]' : 'text-slate-600'}`;
  switch (iconKey) {
    case 'pothole':
      return <AlertTriangle className={cls} strokeWidth={1.9} />;
    case 'flooding':
      return <Waves className={cls} strokeWidth={1.9} />;
    case 'bridge':
      return <Mountain className={cls} strokeWidth={1.9} />;
    case 'streetlight':
      return <Lightbulb className={cls} strokeWidth={1.9} />;
    case 'pole':
      return <Zap className={cls} strokeWidth={1.9} />;
    case 'building':
      return <Building className={cls} strokeWidth={1.9} />;
    case 'obstruction':
      return <TreePine className={cls} strokeWidth={1.9} />;
    case 'signage':
      return <Signpost className={cls} strokeWidth={1.9} />;
    default:
      return <MoreHorizontal className={cls} strokeWidth={1.9} />;
  }
}

export function CitizenIncidentReporter({
  citizen,
  isOffline,
  onQueueOffline,
  onSubmitOnline,
  onViewTickets
}: CitizenIncidentReporterProps) {
  const [gpsCoords, setGpsCoords] = useState<GpsTelemetry>({
    lat: null,
    lng: null,
    barangay: '',
    municipality: '',
    province: '',
    source: 'Unlocated'
  });
  const [latInput, setLatInput] = useState('');
  const [lngInput, setLngInput] = useState('');
  const [isLocating, setIsLocating] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [showManualLocation, setShowManualLocation] = useState(false);

  // Auto-detect DPWH District Engineering Office from real municipality or GPS coordinates
  const autoDetectedDistrict = useMemo(
    () => resolveDistrictByLocation(gpsCoords.municipality, gpsCoords.lat, gpsCoords.lng),
    [gpsCoords.municipality, gpsCoords.lat, gpsCoords.lng]
  );
  const [manualDistrictId, setManualDistrictId] = useState<string | null>(null);
  const [showDistrictSelector, setShowDistrictSelector] = useState(false);
  const [overrideRegionFilter, setOverrideRegionFilter] = useState('ALL');
  const [districtSearch, setDistrictSearch] = useState('');

  const assignedDistrict = useMemo(() => {
    if (manualDistrictId) {
      return DPWH_DISTRICTS.find((d) => d.id === manualDistrictId) || autoDetectedDistrict;
    }
    return autoDetectedDistrict;
  }, [manualDistrictId, autoDetectedDistrict]);

  const isDistrictOverridden =
    manualDistrictId !== null && manualDistrictId !== autoDetectedDistrict.id;

  const rearCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const nativePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [rawLivePhotoUrl, setRawLivePhotoUrl] = useState<string | null>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);

  const {
    videoRef: rearVideoRef,
    isActive: rearCamActive,
    error: rearCamError,
    startCamera: startRearCamera,
    stopCamera: stopRearCamera
  } = useCamera({
    facingMode: 'environment',
    idealWidth: 1280,
    idealHeight: 960,
    fallbackErrorMessage:
      'Live browser rear camera was blocked or unavailable. Use "Device Camera" to capture a real photo.'
  });

  const [category, setCategory] = useState(DEFECT_CATEGORY_ITEMS[0].value);
  const [otherDefectDetail, setOtherDefectDetail] = useState('');
  const [severity, setSeverity] = useState<SeverityId>('low');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmittedTicket, setLastSubmittedTicket] = useState<ComplaintTicket | null>(null);

  const locationText = useMemo(() => {
    const parts = [gpsCoords.barangay, gpsCoords.municipality, gpsCoords.province]
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.join(', ');
  }, [gpsCoords.barangay, gpsCoords.municipality, gpsCoords.province]);

  const detectLiveDeviceGPS = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError(
        'Geolocation is not supported by this browser. Enter coordinates and address manually.'
      );
      setShowManualLocation(true);
      return;
    }

    setIsLocating(true);
    setGpsError('');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude, accuracy } = pos.coords;
        setLatInput(latitude.toFixed(6));
        setLngInput(longitude.toFixed(6));
        setGpsCoords((prev) => ({
          ...prev,
          lat: latitude,
          lng: longitude,
          accuracyMeters: Math.round(accuracy),
          source: 'Live GPS'
        }));
        setManualDistrictId(null);

        if (!isOffline) {
          try {
            const addr = await apiRequest<ReverseGeocodeResponse>(
              `/api/geocode/reverse?lat=${encodeURIComponent(latitude)}&lng=${encodeURIComponent(longitude)}`
            );
            setGpsCoords((prev) => ({
              ...prev,
              barangay: addr.barangay || prev.barangay,
              municipality: addr.municipality || prev.municipality,
              province: addr.province || prev.province
            }));
          } catch {
            // Fallback directly to OpenStreetMap Nominatim for purely static serverless deployments
            try {
              const resp = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude.toFixed(6)}&lon=${longitude.toFixed(6)}&zoom=16&addressdetails=1`
              );
              if (resp.ok) {
                const raw = (await resp.json()) as {
                  address?: Record<string, string | undefined>;
                };
                const a = raw.address || {};
                setGpsCoords((prev) => ({
                  ...prev,
                  barangay:
                    a.quarter || a.village || a.suburb || a.neighbourhood || prev.barangay,
                  municipality: a.city || a.municipality || a.town || a.county || prev.municipality,
                  province: a.province || a.state || a.region || prev.province
                }));
              }
            } catch {
              // Coordinates remain locked even if reverse geocoder is unreachable
            }
          }
        }
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        setShowManualLocation(true);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'GPS permission denied. Allow location access or enter your coordinates and municipality below.'
            : 'Unable to acquire a GPS lock right now. Enter coordinates and municipality below.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, [isOffline]);

  useEffect(() => {
    detectLiveDeviceGPS();
  }, [detectLiveDeviceGPS]);

  const handleCoordinateManualChange = (nextLat: string, nextLng: string) => {
    setLatInput(nextLat);
    setLngInput(nextLng);
    const parsedLat = Number(nextLat);
    const parsedLng = Number(nextLng);
    const validLat =
      nextLat.trim() !== '' && Number.isFinite(parsedLat) && parsedLat >= -90 && parsedLat <= 90;
    const validLng =
      nextLng.trim() !== '' && Number.isFinite(parsedLng) && parsedLng >= -180 && parsedLng <= 180;

    setGpsCoords((prev) => ({
      ...prev,
      lat: validLat ? parsedLat : null,
      lng: validLng ? parsedLng : null,
      source: validLat && validLng ? 'Manual Entry' : 'Unlocated'
    }));
  };

  const captureLiveIncidentPhoto = () => {
    if (!rearVideoRef.current || !rearCanvasRef.current) return;
    if (gpsCoords.lat === null || gpsCoords.lng === null) {
      setFormError('Lock your live GPS or enter valid coordinates before capturing a geo-tagged photo.');
      setShowManualLocation(true);
      return;
    }

    const video = rearVideoRef.current;
    const canvas = rearCanvasRef.current;
    const w = 720;
    const h = 504;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, w, h);
    const rawFrame = canvas.toDataURL('image/jpeg', 0.85);
    setRawLivePhotoUrl(rawFrame);

    burnTelemetryWatermark(ctx, w, h, {
      lat: gpsCoords.lat,
      lng: gpsCoords.lng,
      locationText: locationText || `${gpsCoords.lat.toFixed(5)}, ${gpsCoords.lng.toFixed(5)}`,
      timestamp: formatPhtTimestamp(),
      citizenName: citizen.fullName,
      citizenPhone: citizen.phone,
      districtName: assignedDistrict.shortName
    });

    setCapturedPhotoUrl(encodeBoundedJpeg(canvas, MAX_PHOTO_DATA_URL_LENGTH, 0.78));
    setFormError('');
    stopRearCamera();
  };

  const handleNativePhotoCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Please capture a valid JPEG, PNG, or WebP photo.');
      return;
    }
    if (gpsCoords.lat === null || gpsCoords.lng === null) {
      setFormError('Lock your live GPS or enter valid coordinates before attaching a geo-tagged photo.');
      setShowManualLocation(true);
      return;
    }

    try {
      const rawUrl = await readImageFileAsDataUrl(file);
      setRawLivePhotoUrl(rawUrl);
      const watermarked = await applyWatermarkToImageUrl(rawUrl, {
        lat: gpsCoords.lat,
        lng: gpsCoords.lng,
        locationText: locationText || `${gpsCoords.lat.toFixed(5)}, ${gpsCoords.lng.toFixed(5)}`,
        timestamp: formatPhtTimestamp(),
        citizenName: citizen.fullName,
        citizenPhone: citizen.phone,
        districtName: assignedDistrict.shortName
      });
      setCapturedPhotoUrl(watermarked);
      setFormError('');
    } catch {
      setFormError('Unable to read the captured image. Please try again.');
    }
  };

  // Re-burn watermark onto the captured photo if location or assigned DEO updates
  useEffect(() => {
    if (!rawLivePhotoUrl || gpsCoords.lat === null || gpsCoords.lng === null) return;
    let cancelled = false;

    void applyWatermarkToImageUrl(rawLivePhotoUrl, {
      lat: gpsCoords.lat,
      lng: gpsCoords.lng,
      locationText: locationText || `${gpsCoords.lat.toFixed(5)}, ${gpsCoords.lng.toFixed(5)}`,
      timestamp: formatPhtTimestamp(),
      citizenName: citizen.fullName,
      citizenPhone: citizen.phone,
      districtName: assignedDistrict.shortName
    })
      .then((watermarked) => {
        if (!cancelled) setCapturedPhotoUrl(watermarked);
      })
      .catch(() => {
        // Retain prior watermarked image
      });

    return () => {
      cancelled = true;
    };
  }, [
    rawLivePhotoUrl,
    assignedDistrict.id,
    assignedDistrict.shortName,
    gpsCoords.lat,
    gpsCoords.lng,
    locationText,
    citizen.fullName,
    citizen.phone
  ]);

  const filteredDistricts = useMemo(() => {
    const q = districtSearch.trim().toLowerCase();
    return DPWH_DISTRICTS.filter((d) => {
      const matchesRegion = overrideRegionFilter === 'ALL' || d.regionId === overrideRegionFilter;
      const matchesQuery =
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.region.toLowerCase().includes(q) ||
        d.municipalities.some((m) => m.toLowerCase().includes(q));
      return matchesRegion && matchesQuery;
    });
  }, [overrideRegionFilter, districtSearch]);

  const resolvedCategory = useMemo(() => {
    if (category === 'Other Infrastructure Defect' && otherDefectDetail.trim()) {
      return `Other: ${otherDefectDetail.trim()}`;
    }
    return category;
  }, [category, otherDefectDetail]);

  const handleSubmitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gpsCoords.lat === null || gpsCoords.lng === null) {
      setFormError('Valid GPS coordinates are required before submitting a geo-tagged report.');
      setShowManualLocation(true);
      return;
    }
    if (gpsCoords.municipality.trim().length < 2) {
      setFormError('Enter or verify the City / Municipality of the incident location.');
      setShowManualLocation(true);
      return;
    }
    if (!capturedPhotoUrl) {
      setFormError('Capture a real geo-tagged photo of the infrastructure defect.');
      return;
    }
    if (description.trim().length < 10) {
      setFormError('Provide at least a brief 10-character description or landmark detail.');
      return;
    }
    setFormError('');

    const { mapX, mapY } = projectPhilippinesLatLng(gpsCoords.lat, gpsCoords.lng);
    const resolvedLocationText =
      locationText ||
      `${gpsCoords.municipality.trim()} (${gpsCoords.lat.toFixed(4)}, ${gpsCoords.lng.toFixed(4)})`;

    const newTicket: ComplaintTicket = {
      id: generateTicketId(assignedDistrict.code),
      regionId: assignedDistrict.regionId,
      districtId: assignedDistrict.id,
      districtName: assignedDistrict.name,
      autoDetectedDistrictName: autoDetectedDistrict.name,
      isOverridden: isDistrictOverridden,
      category: resolvedCategory,
      severity,
      locationText: resolvedLocationText,
      municipality: gpsCoords.municipality.trim(),
      lat: gpsCoords.lat,
      lng: gpsCoords.lng,
      mapX,
      mapY,
      description: description.trim(),
      status: 'Submitted',
      submittedAt: formatPhtTimestamp(),
      slaHoursRemaining: getSlaHoursForSeverity(severity),
      photoUrl: capturedPhotoUrl,
      citizen: {
        fullName: citizen.fullName,
        phone: citizen.phone,
        email: citizen.email,
        selfieUrl: citizen.selfieUrl
      },
      remarks: isDistrictOverridden
        ? `Manually routed by citizen to ${assignedDistrict.shortName} (GPS detected ${autoDetectedDistrict.shortName}).`
        : `Auto-routed via GPS & municipal boundary lookup (${assignedDistrict.region}).`,
      resolutionNote: '',
      queuedOffline: isOffline
    };

    if (isOffline) {
      onQueueOffline(newTicket);
      setLastSubmittedTicket(newTicket);
      return;
    }

    setIsSubmitting(true);
    try {
      const saved = await onSubmitOnline(newTicket);
      setLastSubmittedTicket(saved);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to transmit report.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (lastSubmittedTicket) {
    return (
      <SubmissionReceipt
        ticket={lastSubmittedTicket}
        citizenEmail={citizen.email}
        onSubmitAnother={() => {
          setLastSubmittedTicket(null);
          setCapturedPhotoUrl(null);
          setRawLivePhotoUrl(null);
          setDescription('');
          setOtherDefectDetail('');
        }}
        onViewTickets={onViewTickets}
      />
    );
  }

  const formattedCoords =
    gpsCoords.lat !== null && gpsCoords.lng !== null
      ? `${gpsCoords.lat.toFixed(4)}° N, ${gpsCoords.lng.toFixed(4)}° E`
      : 'Waiting for GPS lock...';

  return (
    <form
      onSubmit={handleSubmitIncident}
      className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start"
    >
      {/* PHOTO EVIDENCE CARD: First on Mobile (order-1), Right Column Top on Desktop */}
      <section className="order-1 lg:order-none lg:col-start-8 lg:col-span-5 lg:row-start-1 bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#0F294A]">Geo-Tagged Photo Evidence</h2>
          <span className="font-mono text-[11px] text-slate-500">Auto-Watermark</span>
        </div>

        {capturedPhotoUrl ? (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-200">
              <img
                src={capturedPhotoUrl}
                alt="Geo-watermarked infrastructure evidence"
                className="w-full aspect-[4/3] object-cover"
              />
              <button
                type="button"
                onClick={() => {
                  setCapturedPhotoUrl(null);
                  setRawLivePhotoUrl(null);
                }}
                className="absolute bottom-3 right-3 min-h-[40px] px-3.5 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Retake</span>
              </button>
            </div>
            <p className="text-xs font-medium text-emerald-700 flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0" />
              <span>GPS coordinates, timestamp, and assigned office stamped into photo.</span>
            </p>
          </div>
        ) : rearCamActive ? (
          <div className="space-y-3">
            <div className="relative rounded-xl overflow-hidden bg-slate-950">
              <video
                ref={rearVideoRef}
                autoPlay
                playsInline
                muted
                className="w-full aspect-[4/3] object-cover"
              />
              <div className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-amber-300 font-mono text-[11px] px-3 py-2 tabular-nums">
                {formattedCoords} · {assignedDistrict.shortName}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={stopRearCamera}
                className="min-h-[46px] rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureLiveIncidentPhoto}
                className="min-h-[46px] rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Snap &amp; Geo-Tag</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-5 text-center space-y-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-[#0F294A] flex items-center justify-center mx-auto">
              <Camera className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-[#0F294A]">Capture field evidence photo</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto leading-relaxed">
                Snap a clear photo of the road, streetlight, pole, or building defect. GPS and
                timestamp are embedded automatically.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => void startRearCamera()}
                className="min-h-[46px] px-4 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Open Camera</span>
              </button>
              <button
                type="button"
                onClick={() => nativePhotoInputRef.current?.click()}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-[#0F294A] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Device Camera</span>
              </button>
            </div>
            {rearCamError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5 text-left">
                {rearCamError}
              </p>
            )}
          </div>
        )}

        <canvas ref={rearCanvasRef} className="hidden" />
        <input
          ref={nativePhotoInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          capture="environment"
          onChange={(e) => void handleNativePhotoCapture(e)}
          className="hidden"
        />
      </section>

      {/* MAIN FORM COLUMN: Second on Mobile (order-2), Left Column on Desktop */}
      <div className="order-2 lg:order-none lg:col-start-1 lg:col-span-7 lg:row-start-1 lg:row-span-2 space-y-5">
        {/* 1. Location Lock & Auto-Routed DPWH Office */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <MapPin className="w-3.5 h-3.5 text-[#0F294A] shrink-0" />
                <span>GPS Location &amp; Routing</span>
                {gpsCoords.source === 'Live GPS' && gpsCoords.accuracyMeters !== undefined && (
                  <span className="text-emerald-700 font-mono">
                    · ±{gpsCoords.accuracyMeters}m
                  </span>
                )}
              </div>
              <div className="font-mono text-sm sm:text-base font-semibold text-[#0F294A] tabular-nums">
                {formattedCoords}
              </div>
              <div className="text-xs text-slate-600 flex items-center gap-1.5 flex-wrap">
                <Building2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="font-medium text-[#0F172A]">
                  {isDistrictOverridden ? 'Manual DEO: ' : 'Auto-Routed: '}
                  {assignedDistrict.name}
                </span>
              </div>
              {locationText && (
                <div className="text-xs text-slate-500 truncate">{locationText}</div>
              )}
            </div>

            <button
              type="button"
              onClick={detectLiveDeviceGPS}
              disabled={isLocating}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F294A] flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin' : ''}`} />
              <span>{isLocating ? 'Locating...' : 'Update GPS'}</span>
            </button>
          </div>

          {gpsError && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
              {gpsError}
            </p>
          )}

          {/* Compact Expandable Controls for Manual Address/GPS & 17-Region DEO Override */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setShowManualLocation((prev) => !prev)}
              className="text-xs font-semibold text-[#0F294A] hover:underline flex items-center gap-1.5 cursor-pointer py-1"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>
                {showManualLocation ? 'Hide address & coordinates' : 'Edit address / coordinates'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowDistrictSelector((prev) => !prev)}
              className="text-xs font-semibold text-slate-600 hover:text-[#0F294A] flex items-center gap-1 cursor-pointer py-1"
            >
              <span>Change DPWH office</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${showDistrictSelector ? 'rotate-180' : ''}`}
              />
            </button>
          </div>

          {(showManualLocation || gpsCoords.municipality.trim().length < 2) && (
            <div className="pt-2 space-y-3 border-t border-slate-100">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-mono text-[11px] text-slate-500 mb-1">
                    Latitude *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={latInput}
                    onChange={(e) => handleCoordinateManualChange(e.target.value, lngInput)}
                    placeholder="14.599500"
                    className="w-full h-10 px-3 font-mono text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] text-slate-500 mb-1">
                    Longitude *
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={lngInput}
                    onChange={(e) => handleCoordinateManualChange(latInput, e.target.value)}
                    placeholder="120.984200"
                    className="w-full h-10 px-3 font-mono text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Barangay / Street
                  </label>
                  <input
                    type="text"
                    value={gpsCoords.barangay}
                    onChange={(e) =>
                      setGpsCoords((prev) => ({ ...prev, barangay: e.target.value }))
                    }
                    placeholder="Barangay"
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    City / Municipality *
                  </label>
                  <input
                    type="text"
                    value={gpsCoords.municipality}
                    onChange={(e) =>
                      setGpsCoords((prev) => ({ ...prev, municipality: e.target.value }))
                    }
                    placeholder="City or Municipality"
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Province / Region
                  </label>
                  <input
                    type="text"
                    value={gpsCoords.province}
                    onChange={(e) =>
                      setGpsCoords((prev) => ({ ...prev, province: e.target.value }))
                    }
                    placeholder="Province"
                    className="w-full h-10 px-3 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {showDistrictSelector && (
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={overrideRegionFilter}
                  onChange={(e) => setOverrideRegionFilter(e.target.value)}
                  className="w-full h-10 px-3 text-xs font-medium bg-slate-50 border border-slate-300 rounded-xl text-[#0F172A] focus:border-[#0F294A] focus:outline-none"
                >
                  <option value="ALL">All 17 Philippine Regions</option>
                  {DPWH_REGIONS.map((reg) => (
                    <option key={reg.id} value={reg.id}>
                      {reg.name}
                    </option>
                  ))}
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    value={districtSearch}
                    onChange={(e) => setDistrictSearch(e.target.value)}
                    placeholder="Search city or DEO..."
                    className="w-full h-10 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
                  />
                </div>
              </div>

              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl bg-white">
                {filteredDistricts.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500 text-center">
                    No matching District Engineering Office found.
                  </div>
                ) : (
                  filteredDistricts.map((dist) => (
                    <button
                      key={dist.id}
                      type="button"
                      onClick={() => {
                        setManualDistrictId(dist.id);
                        setShowDistrictSelector(false);
                      }}
                      className={`w-full text-left px-3 py-2.5 text-xs hover:bg-slate-50 flex items-center justify-between cursor-pointer ${
                        assignedDistrict.id === dist.id
                          ? 'bg-slate-100 font-semibold text-[#0F294A]'
                          : 'text-slate-700'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="font-mono text-[10px] text-slate-400">{dist.region}</div>
                        <div className="truncate">{dist.name}</div>
                      </div>
                      {assignedDistrict.id === dist.id && <Check className="w-4 h-4 shrink-0" />}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </section>

        {/* 2. Infrastructure Defect Category Grid (Icons visible on BOTH Mobile and Desktop) */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-[#0F294A]">Infrastructure Defect Type</label>
            <span className="text-xs text-slate-400">Select one</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {DEFECT_CATEGORY_ITEMS.map((item) => {
              const isSelected = category === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setCategory(item.value)}
                  className={`min-h-[82px] sm:min-h-[88px] p-3 rounded-2xl border flex flex-col items-center justify-center text-center gap-2 transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#0F294A]/[0.05] border-[#0F294A] ring-1 ring-[#0F294A] text-[#0F294A]'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected ? 'bg-[#0F294A]/10' : 'bg-slate-100'
                    }`}
                  >
                    <DefectTileIcon iconKey={item.icon} active={isSelected} />
                  </div>
                  <span className="text-xs font-semibold leading-tight">
                    <span className="sm:hidden">{item.shortLabel}</span>
                    <span className="hidden sm:inline">{item.value}</span>
                  </span>
                </button>
              );
            })}
          </div>

          {category === 'Other Infrastructure Defect' && (
            <div className="pt-1">
              <input
                type="text"
                value={otherDefectDetail}
                onChange={(e) => setOtherDefectDetail(e.target.value)}
                placeholder="Specify defect type (e.g., sidewalk collapse, open manhole, footbridge rail)..."
                className="w-full h-11 px-3.5 text-sm bg-white border border-slate-300 rounded-xl focus:border-[#0F294A] focus:outline-none"
              />
            </div>
          )}
        </section>

        {/* 3. Road / Site Passability Segmented Control */}
        <section className="space-y-2.5">
          <label className="block text-sm font-bold text-[#0F294A]">
            Passability &amp; Hazard Level
          </label>
          <div className="grid grid-cols-3 p-1 rounded-2xl bg-slate-200/70">
            {SEVERITY_OPTIONS.map((sev) => {
              const active = severity === sev.id;
              return (
                <button
                  key={sev.id}
                  type="button"
                  onClick={() => setSeverity(sev.id)}
                  className={`min-h-[44px] rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? sev.id === 'high'
                        ? 'bg-red-600 text-white shadow-xs'
                        : sev.id === 'medium'
                          ? 'bg-[#D97706] text-white shadow-xs'
                          : 'bg-white text-[#0F294A] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sev.label}
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Field Observations & Landmark Details */}
        <section className="space-y-2">
          <label className="block text-sm font-bold text-[#0F294A]">
            Field Observations &amp; Landmarks
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe affected lane, building/pole number, hazard size, or nearest landmark..."
            className="w-full p-3.5 text-sm bg-white border border-slate-200 rounded-2xl focus:border-[#0F294A] focus:ring-2 focus:ring-[#0F294A]/10 focus:outline-none resize-y"
          />
        </section>
      </div>

      {/* ROUTING SUMMARY & SUBMIT CTA: Bottom on Mobile (order-3), Right Column Below Photo on Desktop */}
      <section className="order-3 lg:order-none lg:col-start-8 lg:col-span-5 lg:row-start-2 space-y-3">
        {formError && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {formError}
          </div>
        )}

        <div className="text-xs text-slate-600 px-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <span className="font-semibold text-[#0F294A]">Routing:</span>
          <span className="font-mono tabular-nums">{formattedCoords}</span>
          <span className="text-slate-300">·</span>
          <span className="font-medium text-slate-700">{assignedDistrict.shortName}</span>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full h-12 rounded-xl bg-[#0F294A] hover:bg-[#173863] disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm active:scale-[0.99] transition-all cursor-pointer"
        >
          <span>
            {isSubmitting
              ? 'Submitting Report...'
              : isOffline
                ? 'Save to Offline Queue'
                : 'Submit Official Report'}
          </span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </form>
  );
}
