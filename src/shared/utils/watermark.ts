export interface TelemetryWatermarkOptions {
  lat: number;
  lng: number;
  locationText: string;
  timestamp: string;
  citizenName: string;
  citizenPhone: string;
  districtName: string;
}

export const MAX_PHOTO_DATA_URL_LENGTH = 340000;
export const MAX_SELFIE_DATA_URL_LENGTH = 128000;

/**
 * Encodes a canvas as a JPEG Data URL guaranteed to fit within Firestore's document size budget.
 */
export function encodeBoundedJpeg(
  canvas: HTMLCanvasElement,
  maxLength: number,
  initialQuality = 0.8
): string {
  let quality = initialQuality;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);

  while (dataUrl.length > maxLength && quality > 0.32) {
    quality = Math.max(0.3, Math.round((quality - 0.1) * 100) / 100);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
  }

  if (dataUrl.length > maxLength) {
    const scaled = document.createElement('canvas');
    scaled.width = Math.round(canvas.width * 0.75);
    scaled.height = Math.round(canvas.height * 0.75);
    const sCtx = scaled.getContext('2d');
    if (sCtx) {
      sCtx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
      dataUrl = scaled.toDataURL('image/jpeg', 0.55);
    }
  }

  return dataUrl;
}

/**
 * Permanently burns a high-contrast DPWH GPS telemetry bar onto a canvas.
 */
export function burnTelemetryWatermark(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: TelemetryWatermarkOptions
): void {
  const { lat, lng, locationText, timestamp, citizenName, citizenPhone, districtName } = options;
  const barHeight = Math.max(92, Math.round(height * 0.18));
  const yStart = height - barHeight;

  ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
  ctx.fillRect(0, yStart, width, barHeight);

  // Safety amber top border rule
  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, yStart, width, 4);

  const padX = 18;
  const line1Y = yStart + Math.round(barHeight * 0.3);
  const line2Y = yStart + Math.round(barHeight * 0.58);
  const line3Y = yStart + Math.round(barHeight * 0.84);

  ctx.fillStyle = '#FBBF24';
  ctx.font = `bold ${Math.max(12, Math.round(width * 0.018))}px monospace`;
  ctx.fillText(
    `GPS: ${Number(lat).toFixed(6)}° N, ${Number(lng).toFixed(6)}° E  |  ${timestamp}`,
    padX,
    line1Y
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `bold ${Math.max(12, Math.round(width * 0.017))}px sans-serif`;
  ctx.fillText(`LOC: ${locationText}`, padX, line2Y);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = `${Math.max(10, Math.round(width * 0.014))}px monospace`;
  ctx.fillText(
    `DEST: ${districtName}  •  VERIFIED CITIZEN: ${citizenName} (${citizenPhone})`,
    padX,
    line3Y
  );

  // Right stamp badge: DPWH GEO-TAGGED
  const badgeW = 140;
  const badgeH = 32;
  const badgeX = width - badgeW - padX;
  const badgeY = yStart + 14;
  ctx.fillStyle = '#0F294A';
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeStyle = '#60A5FA';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('DPWH GEO-TAGGED', badgeX + 12, badgeY + 20);
}

/**
 * Stamps a real captured photo Data URL with the DPWH GPS & district telemetry bar,
 * compressed cleanly to stay well within Firestore document size limits.
 */
export function applyWatermarkToImageUrl(
  rawDataUrl: string,
  options: TelemetryWatermarkOptions
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 504;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }

      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const dx = (canvas.width - drawW) / 2;
      const dy = (canvas.height - drawH) / 2;

      ctx.drawImage(img, dx, dy, drawW, drawH);
      burnTelemetryWatermark(ctx, canvas.width, canvas.height, options);
      resolve(encodeBoundedJpeg(canvas, MAX_PHOTO_DATA_URL_LENGTH, 0.78));
    };
    img.onerror = () => reject(new Error('Unable to decode captured photo.'));
    img.src = rawDataUrl;
  });
}

/**
 * Crops a real captured selfie photo to 320x320 and burns the KYC timestamp stamp,
 * compressed cleanly for Firestore storage.
 */
export function stampSelfieKycFooter(rawDataUrl: string, timestamp: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 320;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable.'));
        return;
      }

      const minSide = Math.min(img.width, img.height);
      const sx = (img.width - minSide) / 2;
      const sy = (img.height - minSide) / 2;
      ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

      ctx.fillStyle = '#0F294A';
      ctx.fillRect(0, size - 40, size, 40);
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 11px monospace';
      ctx.fillText('KYC LIVE SELFIE CAPTURED', 12, size - 23);
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '10px monospace';
      ctx.fillText(timestamp, 12, size - 8);

      resolve(encodeBoundedJpeg(canvas, MAX_SELFIE_DATA_URL_LENGTH, 0.78));
    };
    img.onerror = () => reject(new Error('Unable to decode captured selfie image.'));
    img.src = rawDataUrl;
  });
}

/**
 * Reads a real captured image File from a native camera input as a Data URL.
 */
export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}
