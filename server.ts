import 'dotenv/config';
import express, { type Request } from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { citizenAuthRouter } from './server/routes/citizenAuth.ts';
import { citizenComplaintsRouter } from './server/routes/citizenComplaints.ts';
import { geocodeRouter } from './server/routes/geocode.ts';
import { officeAuthRouter } from './server/routes/officeAuth.ts';
import { officeComplaintsRouter } from './server/routes/officeComplaints.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DIST_DIR = path.resolve(__dirname, 'dist');
const HAS_BUILT_DIST = fs.existsSync(path.join(DIST_DIR, 'index.html'));
const IS_PRODUCTION =
  process.env.NODE_ENV === 'production' ||
  (process.env.NODE_ENV !== 'development' && Boolean(process.env.K_SERVICE) && HAS_BUILT_DIST);

type DomainScope = 'citizen' | 'office' | 'shared';

function normalizeHost(raw: string | undefined): string {
  if (!raw) return '';
  return raw.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}

const APP_TARGET = (process.env.APP_TARGET || '').trim().toLowerCase();
const CITIZEN_DOMAIN = normalizeHost(
  process.env.CITIZEN_DOMAIN || process.env.VITE_CITIZEN_DOMAIN
);
const OFFICE_DOMAIN = normalizeHost(
  process.env.OFFICE_DOMAIN || process.env.VITE_OFFICE_DOMAIN
);

function resolveDomainScope(req: Request): DomainScope {
  if (APP_TARGET === 'citizen') return 'citizen';
  if (APP_TARGET === 'office') return 'office';

  const forwarded = req.headers['x-forwarded-host'];
  const hostHeader = Array.isArray(forwarded) ? forwarded[0] : forwarded || req.headers.host;
  const host = normalizeHost(hostHeader);

  if (
    (CITIZEN_DOMAIN && host === CITIZEN_DOMAIN) ||
    host.startsWith('citizen.') ||
    host.startsWith('report.')
  ) {
    return 'citizen';
  }
  if (
    (OFFICE_DOMAIN && host === OFFICE_DOMAIN) ||
    host.startsWith('office.') ||
    host.startsWith('monitor.') ||
    host.startsWith('admin.')
  ) {
    return 'office';
  }

  return 'shared';
}

function getAllowedOrigins(): Set<string> {
  const raw = process.env.ALLOWED_ORIGINS || '';
  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  if (CITIZEN_DOMAIN) origins.push(`https://${CITIZEN_DOMAIN}`);
  if (OFFICE_DOMAIN) origins.push(`https://${OFFICE_DOMAIN}`);
  return new Set(origins);
}

async function createServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const allowedOrigins = getAllowedOrigins();

  app.use(express.json({ limit: '6mb' }));

  // Explicit allowlist-only CORS for separate-domain deployments (never wildcard on auth APIs)
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Host-enforced API isolation when deployed on dedicated Citizen vs Office domains
  app.use('/api/citizen', (req, res, next) => {
    if (resolveDomainScope(req) === 'office') {
      res.status(404).json({ error: 'Citizen API is not available on the Office domain.' });
      return;
    }
    next();
  });
  app.use('/api/geocode', (req, res, next) => {
    if (resolveDomainScope(req) === 'office') {
      res.status(404).json({ error: 'Geocode API is not available on the Office domain.' });
      return;
    }
    next();
  });
  app.use('/api/office', (req, res, next) => {
    if (resolveDomainScope(req) === 'citizen') {
      res.status(404).json({ error: 'Office API is not available on the Citizen domain.' });
      return;
    }
    next();
  });

  // System 1: Citizen Field Reporter API
  app.use('/api/citizen/auth', citizenAuthRouter);
  app.use('/api/citizen/complaints', citizenComplaintsRouter);
  app.use('/api/geocode', geocodeRouter);

  // System 2: DPWH Office Monitor API
  app.use('/api/office/auth', officeAuthRouter);
  app.use('/api/office/complaints', officeComplaintsRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // Dedicated Citizen domain PWA manifest uses root "/" as start_url
  app.get('/manifest.webmanifest', (req, res, next) => {
    const scope = resolveDomainScope(req);
    if (scope === 'office') {
      res.status(404).end();
      return;
    }
    if (scope !== 'citizen') {
      next();
      return;
    }
    res
      .status(200)
      .set('Content-Type', 'application/manifest+json')
      .json({
        id: '/',
        name: 'DPWH Infra-Watch — Citizen Field Reporter',
        short_name: 'Infra-Watch',
        description:
          'Submit verified, geo-tagged road and infrastructure reports directly to DPWH District Engineering Offices.',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#0F294A',
        background_color: '#F8FAFC',
        prefer_related_applications: false,
        categories: ['government', 'utilities', 'navigation'],
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          {
            src: '/pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      });
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        allowedHosts: true
      },
      appType: 'custom'
    });
    app.use(vite.middlewares);

    app.use(async (req, res, next) => {
      if (req.method !== 'GET') return next();
      const scope = resolveDomainScope(req);
      const pathname = req.path.toLowerCase();

      if (scope === 'citizen' && pathname.startsWith('/office')) {
        res.status(404).send('Not found on Citizen domain.');
        return;
      }
      if (scope === 'office' && pathname.startsWith('/citizen')) {
        res.status(404).send('Not found on Office domain.');
        return;
      }

      const entryFile =
        scope === 'citizen'
          ? 'citizen.html'
          : scope === 'office'
            ? 'office.html'
            : 'index.html';

      try {
        const url = req.originalUrl;
        const templatePath = path.resolve(__dirname, entryFile);
        const template = fs.readFileSync(templatePath, 'utf-8');
        const html = await vite.transformIndexHtml(url, template);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use((req, res, next) => {
      if (req.method !== 'GET') return next();
      const scope = resolveDomainScope(req);
      const pathname = req.path.toLowerCase();

      if (scope === 'citizen' && pathname.startsWith('/office')) {
        res.status(404).send('Not found on Citizen domain.');
        return;
      }
      if (scope === 'office' && pathname.startsWith('/citizen')) {
        res.status(404).send('Not found on Office domain.');
        return;
      }

      const entryFile =
        scope === 'citizen'
          ? 'citizen.html'
          : scope === 'office'
            ? 'office.html'
            : 'index.html';

      res.sendFile(path.join(distDir, entryFile));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`DPWH Infra-Watch PH server running on http://0.0.0.0:${PORT}`);
  });
}

void createServer();
