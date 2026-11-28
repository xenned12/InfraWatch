import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, LocateFixed, Minus, Navigation, Plus } from 'lucide-react';
import { ComplaintTicket } from '../../../shared/types';

interface PhilippinesGisMapProps {
  complaints: ComplaintTicket[];
  selectedTicketId: string | null;
  onSelectTicket: (ticketId: string) => void;
  heightClassName?: string;
}

const PH_DEFAULT_CENTER: [number, number] = [12.8797, 121.774];
const PH_DEFAULT_ZOOM = 6;

function getStatusColor(status: ComplaintTicket['status']): string {
  if (status === 'Resolved') return '#15803D';
  if (status === 'Crew Dispatched') return '#D97706';
  return '#DC2626';
}

/**
 * Builds an XSS-safe DOM node for Leaflet marker popups using textContent only.
 */
function buildSafePopupElement(ticket: ComplaintTicket): HTMLDivElement {
  const wrapper = document.createElement('div');
  wrapper.style.fontFamily = '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif';
  wrapper.style.minWidth = '195px';

  const idEl = document.createElement('div');
  idEl.style.fontFamily = '"IBM Plex Mono", ui-monospace, monospace';
  idEl.style.fontSize = '11px';
  idEl.style.fontWeight = '700';
  idEl.style.color = '#0F294A';
  idEl.textContent = ticket.id;

  const catEl = document.createElement('div');
  catEl.style.fontSize = '12px';
  catEl.style.fontWeight = '700';
  catEl.style.color = '#0F172A';
  catEl.style.marginTop = '2px';
  catEl.textContent = ticket.category;

  const locEl = document.createElement('div');
  locEl.style.fontSize = '11px';
  locEl.style.color = '#475569';
  locEl.style.marginTop = '2px';
  locEl.textContent = ticket.locationText;

  const metaEl = document.createElement('div');
  metaEl.style.fontFamily = '"IBM Plex Mono", ui-monospace, monospace';
  metaEl.style.fontSize = '10px';
  metaEl.style.color = '#334155';
  metaEl.style.marginTop = '4px';
  metaEl.textContent = `${ticket.status.toUpperCase()} · ${ticket.lat.toFixed(5)}°N, ${ticket.lng.toFixed(5)}°E`;

  wrapper.append(idEl, catEl, locEl, metaEl);
  return wrapper;
}

export function PhilippinesGisMap({
  complaints,
  selectedTicketId,
  onSelectTicket,
  heightClassName = 'h-[420px] xl:h-[632px]'
}: PhilippinesGisMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectTicket);
  onSelectRef.current = onSelectTicket;

  // Initialize Leaflet + OpenStreetMap once and observe container resizes
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: PH_DEFAULT_CENTER,
      zoom: PH_DEFAULT_ZOOM,
      minZoom: 5,
      maxZoom: 19,
      zoomControl: false,
      scrollWheelZoom: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layerGroup;

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        map.invalidateSize();
      });
      observer.observe(container);
    }

    return () => {
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  // Sync complaint pins onto OpenStreetMap layer
  useEffect(() => {
    const layerGroup = markersLayerRef.current;
    if (!layerGroup) return;

    layerGroup.clearLayers();

    complaints.forEach((ticket) => {
      if (!Number.isFinite(ticket.lat) || !Number.isFinite(ticket.lng)) return;

      const isSelected = selectedTicketId === ticket.id;
      const fillColor = getStatusColor(ticket.status);

      const marker = L.circleMarker([ticket.lat, ticket.lng], {
        radius: isSelected ? 10 : 7,
        fillColor,
        color: isSelected ? '#0F294A' : '#FFFFFF',
        weight: isSelected ? 3 : 2,
        opacity: 1,
        fillOpacity: 0.94
      });

      marker.bindPopup(buildSafePopupElement(ticket));
      marker.bindTooltip(`${ticket.municipality} (${ticket.status})`, {
        direction: 'top',
        offset: [0, -8]
      });

      marker.on('click', () => {
        onSelectRef.current(ticket.id);
      });

      marker.addTo(layerGroup);

      if (isSelected) {
        marker.bringToFront();
      }
    });
  }, [complaints, selectedTicketId]);

  // Smoothly focus map on selected complaint ticket
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !selectedTicketId) return;

    const selected = complaints.find((c) => c.id === selectedTicketId);
    if (!selected || !Number.isFinite(selected.lat) || !Number.isFinite(selected.lng)) return;

    const targetZoom = Math.max(map.getZoom(), 13);
    map.flyTo([selected.lat, selected.lng], targetZoom, {
      duration: 0.6
    });
  }, [selectedTicketId, complaints]);

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  const handleResetView = () => {
    mapInstanceRef.current?.flyTo(PH_DEFAULT_CENTER, PH_DEFAULT_ZOOM, { duration: 0.6 });
  };

  const handleFitAllPins = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const validCoords = complaints
      .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng))
      .map((c): [number, number] => [c.lat, c.lng]);

    if (validCoords.length === 0) {
      handleResetView();
      return;
    }

    if (validCoords.length === 1) {
      map.flyTo(validCoords[0], 14, { duration: 0.6 });
      return;
    }

    map.fitBounds(L.latLngBounds(validCoords), { padding: [36, 36], maxZoom: 14 });
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
      {/* Slim Header & Unboxed Status Legend */}
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Navigation className="w-4 h-4 text-[#0F294A] shrink-0" />
          <h2 className="text-sm font-bold text-[#0F294A] truncate">Philippines GIS Map</h2>
        </div>

        <div className="flex items-center gap-3 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-600" />
            Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#D97706]" />
            Dispatched
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-700" />
            Resolved
          </span>
        </div>
      </div>

      {/* Isolated Map Stacking Context with Floating Controls */}
      <div className={`relative z-0 w-full bg-slate-100 ${heightClassName}`}>
        <div
          ref={mapContainerRef}
          className="w-full h-full"
          aria-label="Interactive OpenStreetMap complaint plot"
        />

        {/* Floating Top-Left Zoom Controls */}
        <div className="absolute top-3 left-3 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col divide-y divide-slate-200">
          <button
            type="button"
            onClick={handleZoomIn}
            className="w-9 h-9 text-[#0F294A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            title="Zoom In"
            aria-label="Zoom in map"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            className="w-9 h-9 text-[#0F294A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            title="Zoom Out"
            aria-label="Zoom out map"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        {/* Floating Top-Right Quick Focus Controls */}
        <div className="absolute top-3 right-3 z-[400] flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleFitAllPins}
            className="h-9 px-3 bg-white/95 backdrop-blur-sm hover:bg-slate-100 border border-slate-200 rounded-xl shadow-sm text-[#0F294A] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Fit all complaint pins"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>Fit Pins</span>
          </button>
          <button
            type="button"
            onClick={handleResetView}
            className="h-9 px-3 bg-white/95 backdrop-blur-sm hover:bg-slate-100 border border-slate-200 rounded-xl shadow-sm text-[#0F294A] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Reset to Philippines view"
          >
            <Crosshair className="w-3.5 h-3.5" />
            <span>PH View</span>
          </button>
        </div>
      </div>
    </section>
  );
}
