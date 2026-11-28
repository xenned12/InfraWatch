import React, { useState, useEffect, useRef } from 'react';
import { Download, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { ComplaintTicket } from '../../../shared/types';
import { downloadEvidenceImage } from '../../../shared/utils/export';

interface ImageLightboxModalProps {
  ticket: ComplaintTicket | null;
  onClose: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

export function ImageLightboxModal({ ticket, onClose }: ImageLightboxModalProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [ticket?.id]);

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100));
  };

  const handleZoomOut = () => {
    setZoom((prev) => {
      const next = Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100);
      if (next <= 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleResetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    if (!ticket) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((prev) => Math.min(MAX_ZOOM, Math.round((prev + ZOOM_STEP) * 100) / 100));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((prev) => {
          const next = Math.max(MIN_ZOOM, Math.round((prev - ZOOM_STEP) * 100) / 100);
          if (next <= 1) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ticket, onClose]);

  if (!ticket) return null;

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setIsDragging(false);
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/92 backdrop-blur-xs z-50 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={`Full evidence image viewer for ${ticket.id}`}
      onClick={onClose}
    >
      {/* Top Inspection Bar */}
      <div
        className="bg-[#0F294A] border-b border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-white pt-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Maximize2 className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="font-mono text-xs sm:text-sm font-bold text-white">
              {ticket.id}
            </span>
            <span className="text-xs text-slate-300 truncate hidden sm:inline">
              · {ticket.category}
            </span>
          </div>
          <div className="font-mono text-[11px] text-slate-300 truncate mt-0.5 tabular-nums">
            {ticket.locationText} ({ticket.lat.toFixed(6)}° N, {ticket.lng.toFixed(6)}° E)
          </div>
        </div>

        {/* Zoom & Action Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            className="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            title="Zoom Out (-)"
            aria-label="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
            <span className="hidden sm:inline">Out</span>
          </button>

          <span className="min-h-[38px] px-2.5 rounded-xl bg-black/25 font-mono text-xs font-semibold text-amber-300 flex items-center justify-center min-w-[58px] tabular-nums">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            className="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            title="Zoom In (+)"
            aria-label="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
            <span className="hidden sm:inline">In</span>
          </button>

          <button
            type="button"
            onClick={handleResetZoom}
            className="min-h-[38px] px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
            title="Reset Zoom (0)"
            aria-label="Reset zoom"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={() => downloadEvidenceImage(ticket)}
            className="min-h-[38px] px-3 rounded-xl bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Download</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-white/10 hover:bg-red-600 text-white flex items-center justify-center cursor-pointer ml-1"
            aria-label="Close full image view"
            title="Close (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Interactive Zoom / Pan Canvas Area */}
      <div
        className={`flex-1 overflow-hidden flex items-center justify-center p-4 select-none ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
        }`}
        onClick={(e) => {
          e.stopPropagation();
          if (zoom === 1) handleZoomIn();
        }}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <img
          src={ticket.photoUrl}
          alt={`Full view evidence for ${ticket.id}`}
          draggable={false}
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 140ms ease-out'
          }}
          className="max-w-[92vw] max-h-[82vh] object-contain rounded-xl shadow-2xl"
        />
      </div>

      {/* Footer Hint Bar */}
      <div
        className="bg-[#0F294A] border-t border-white/10 px-4 py-2 text-center font-mono text-[11px] text-slate-300 pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        Scroll or press + / - to zoom · Drag when zoomed to pan · Press 0 to reset · Esc to close
      </div>
    </div>
  );
}
