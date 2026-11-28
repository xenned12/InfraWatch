import { Router } from 'express';

export const geocodeRouter = Router();

interface NominatimAddress {
  quarter?: string;
  neighbourhood?: string;
  suburb?: string;
  village?: string;
  hamlet?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
  region?: string;
  province?: string;
}

interface NominatimResponse {
  display_name?: string;
  address?: NominatimAddress;
}

geocodeRouter.get('/reverse', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    res.status(400).json({ error: 'Valid numeric latitude and longitude are required.' });
    return;
  }

  try {
    const params = new URLSearchParams({
      format: 'jsonv2',
      lat: lat.toFixed(6),
      lon: lng.toFixed(6),
      zoom: '16',
      addressdetails: '1'
    });

    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?${params.toString()}`,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'DPWH-InfraWatch-PH/3.0'
        },
        signal: AbortSignal.timeout(5000)
      }
    );

    if (!response.ok) {
      res.status(502).json({ error: 'Reverse geocoding service temporarily unavailable.' });
      return;
    }

    const data = (await response.json()) as NominatimResponse;
    const addr = data.address ?? {};

    const barangay =
      addr.quarter || addr.village || addr.suburb || addr.neighbourhood || addr.hamlet || '';
    const municipality =
      addr.city || addr.municipality || addr.town || addr.county || '';
    const province = addr.province || addr.state || addr.region || '';

    res.json({
      barangay,
      municipality,
      province,
      displayName: data.display_name || ''
    });
  } catch {
    res.status(502).json({ error: 'Unable to resolve address from coordinates right now.' });
  }
});
