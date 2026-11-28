import crypto from 'node:crypto';
import { Router } from 'express';
import {
  hashPassword,
  issueSessionToken,
  requireRole,
  revokeSessionToken,
  safeCompareSecret,
  verifyPassword,
  type AuthenticatedRequest
} from '../auth.ts';
import { store } from '../store.ts';
import { isValidEmail, isValidNonEmptyString } from '../validation.ts';

export const officeAuthRouter = Router();

officeAuthRouter.get('/status', (_req, res) => {
  if (store.isOfficeEnvPasscodeSet()) {
    res.json({ mode: 'env' });
    return;
  }
  if (store.claimedOfficeAdmin) {
    res.json({ mode: 'claimed' });
    return;
  }
  res.json({ mode: 'bootstrap' });
});

officeAuthRouter.post('/bootstrap', async (req, res) => {
  // Bootstrap is strictly disabled once env passcode is configured or an admin has already claimed it
  if (store.isOfficeEnvPasscodeSet()) {
    res.status(409).json({
      error: 'Office Monitor is configured via server passcode. Please sign in directly.'
    });
    return;
  }
  if (store.claimedOfficeAdmin) {
    res.status(409).json({
      error: 'Office Monitor administrator account has already been claimed. Please sign in.'
    });
    return;
  }

  const { fullName, email, password, regionScope, districtScope } = req.body ?? {};

  if (!isValidNonEmptyString(fullName, 3, 120)) {
    res.status(400).json({ error: 'Enter the officer full name (3 to 120 characters).' });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid official DPWH email address.' });
    return;
  }
  if (!isValidNonEmptyString(password, 8, 128)) {
    res.status(400).json({ error: 'Officer password must be at least 8 characters long.' });
    return;
  }

  const resolvedRegion = isValidNonEmptyString(regionScope, 2, 16) ? regionScope.trim() : 'ALL';
  const resolvedDistrict =
    resolvedRegion === 'ALL'
      ? 'ALL'
      : isValidNonEmptyString(districtScope, 2, 32)
        ? districtScope.trim()
        : 'ALL';

  try {
    const passwordHash = await hashPassword(password);
    // Double-check after async hash to ensure atomic one-time claim
    if (store.claimedOfficeAdmin || store.isOfficeEnvPasscodeSet()) {
      res.status(409).json({ error: 'Office Monitor console has already been claimed.' });
      return;
    }

    const adminAccount = {
      id: `off-${crypto.randomUUID()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      emailNormalized: email.trim().toLowerCase(),
      passwordHash,
      regionScope: resolvedRegion,
      districtScope: resolvedDistrict,
      claimedAt: new Date().toISOString()
    };

    store.claimedOfficeAdmin = adminAccount;
    store.save();
    const token = issueSessionToken({
      sub: adminAccount.id,
      role: 'office',
      regionScope: adminAccount.regionScope,
      districtScope: adminAccount.districtScope
    });

    res.status(201).json({
      token,
      officer: {
        id: adminAccount.id,
        fullName: adminAccount.fullName,
        email: adminAccount.email,
        regionScope: adminAccount.regionScope,
        districtScope: adminAccount.districtScope,
        roleTitle:
          adminAccount.regionScope === 'ALL'
            ? 'DPWH Central Office Operations'
            : `DPWH ${adminAccount.regionScope} Monitoring Officer`
      }
    });
  } catch {
    res.status(500).json({ error: 'Unable to initialize DPWH Office Monitor administrator.' });
  }
});

officeAuthRouter.post('/login', async (req, res) => {
  const { email, password, fullName, regionScope, districtScope } = req.body ?? {};

  if (!isValidEmail(email) || !isValidNonEmptyString(password, 1, 128)) {
    res.status(400).json({ error: 'Enter your official DPWH email and password.' });
    return;
  }

  // Configured environment passcode always takes precedence
  if (store.isOfficeEnvPasscodeSet()) {
    const envPasscode = process.env.DPWH_OFFICE_PASSCODE!.trim();
    if (!safeCompareSecret(password, envPasscode)) {
      res.status(401).json({ error: 'Invalid DPWH Office credentials.' });
      return;
    }

    const resolvedRegion = isValidNonEmptyString(regionScope, 2, 16) ? regionScope.trim() : 'ALL';
    const resolvedDistrict =
      resolvedRegion === 'ALL'
        ? 'ALL'
        : isValidNonEmptyString(districtScope, 2, 32)
          ? districtScope.trim()
          : 'ALL';
    const officerId = `off-env-${crypto.randomUUID()}`;
    const officerName = isValidNonEmptyString(fullName, 2, 120)
      ? fullName.trim()
      : email.trim().split('@')[0];

    const token = issueSessionToken({
      sub: officerId,
      role: 'office',
      regionScope: resolvedRegion,
      districtScope: resolvedDistrict
    });

    res.json({
      token,
      officer: {
        id: officerId,
        fullName: officerName,
        email: email.trim(),
        regionScope: resolvedRegion,
        districtScope: resolvedDistrict,
        roleTitle:
          resolvedRegion === 'ALL'
            ? 'DPWH Central Office Operations'
            : `DPWH ${resolvedRegion} Monitoring Officer`
      }
    });
    return;
  }

  const claimed = store.claimedOfficeAdmin;
  if (!claimed) {
    res.status(400).json({
      error: 'Office Monitor has not been initialized yet. Complete first-run setup first.'
    });
    return;
  }

  if (claimed.emailNormalized !== email.trim().toLowerCase()) {
    res.status(401).json({ error: 'Invalid DPWH Office credentials.' });
    return;
  }

  try {
    const valid = await verifyPassword(password, claimed.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid DPWH Office credentials.' });
      return;
    }

    const token = issueSessionToken({
      sub: claimed.id,
      role: 'office',
      regionScope: claimed.regionScope,
      districtScope: claimed.districtScope
    });

    res.json({
      token,
      officer: {
        id: claimed.id,
        fullName: claimed.fullName,
        email: claimed.email,
        regionScope: claimed.regionScope,
        districtScope: claimed.districtScope,
        roleTitle:
          claimed.regionScope === 'ALL'
            ? 'DPWH Central Office Operations'
            : `DPWH ${claimed.regionScope} Monitoring Officer`
      }
    });
  } catch {
    res.status(500).json({ error: 'Unable to verify office credentials.' });
  }
});

officeAuthRouter.post('/logout', requireRole('office'), (req: AuthenticatedRequest, res) => {
  if (req.auth?.jti) {
    revokeSessionToken(req.auth.jti);
  }
  res.json({ ok: true });
});
