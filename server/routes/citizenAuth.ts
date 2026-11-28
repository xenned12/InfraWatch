import crypto from 'node:crypto';
import { Router } from 'express';
import {
  hashPassword,
  issueSessionToken,
  requireRole,
  revokeSessionToken,
  verifyPassword,
  type AuthenticatedRequest
} from '../auth.ts';
import { store } from '../store.ts';
import {
  isValidEmail,
  isValidNonEmptyString,
  isValidPHPhone,
  isValidSafeImageDataUrl,
  normalizePHPhone
} from '../validation.ts';

export const citizenAuthRouter = Router();

citizenAuthRouter.post('/register', async (req, res) => {
  const { fullName, phone, email, password, selfieUrl } = req.body ?? {};

  if (!isValidNonEmptyString(fullName, 3, 120)) {
    res.status(400).json({ error: 'Enter your full legal name (3 to 120 characters).' });
    return;
  }
  if (!isValidPHPhone(phone)) {
    res.status(400).json({
      error: 'Enter a valid Philippine mobile number (+639XXXXXXXXX or 09XXXXXXXXX).'
    });
    return;
  }
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (!isValidNonEmptyString(password, 8, 128)) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  if (!isValidSafeImageDataUrl(selfieUrl)) {
    res.status(400).json({
      error: 'Live complainant selfie image (JPEG/PNG) is required for KYC verification.'
    });
    return;
  }

  const emailNormalized = email.trim().toLowerCase();
  const normalizedPhone = normalizePHPhone(phone);
  const phoneDigits = normalizedPhone.replace(/[^\d+]/g, '');

  if (store.findCitizenByIdentifier(emailNormalized) || store.findCitizenByIdentifier(phoneDigits)) {
    res.status(409).json({
      error: 'An account with this email or mobile number already exists. Please sign in.'
    });
    return;
  }

  try {
    const passwordHash = await hashPassword(password);
    const id = `cit-${crypto.randomUUID()}`;
    const verifiedAt = new Date().toISOString();

    const account = {
      id,
      fullName: fullName.trim(),
      phone: normalizedPhone,
      phoneDigits,
      email: email.trim(),
      emailNormalized,
      selfieUrl,
      passwordHash,
      verifiedAt
    };

    store.citizensById.set(id, account);
    store.save();
    const token = issueSessionToken({ sub: id, role: 'citizen' });

    res.status(201).json({
      token,
      citizen: {
        id: account.id,
        fullName: account.fullName,
        phone: account.phone,
        email: account.email,
        selfieUrl: account.selfieUrl,
        verifiedAt: account.verifiedAt
      }
    });
  } catch {
    res.status(500).json({ error: 'Unable to complete citizen registration.' });
  }
});

citizenAuthRouter.post('/login', async (req, res) => {
  const { identifier, password } = req.body ?? {};

  if (!isValidNonEmptyString(identifier, 3, 160) || !isValidNonEmptyString(password, 1, 128)) {
    res.status(400).json({ error: 'Enter your registered email or mobile number and password.' });
    return;
  }

  const account = store.findCitizenByIdentifier(identifier);
  if (!account) {
    res.status(401).json({ error: 'Invalid citizen credentials.' });
    return;
  }

  try {
    const valid = await verifyPassword(password, account.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid citizen credentials.' });
      return;
    }

    const token = issueSessionToken({ sub: account.id, role: 'citizen' });
    res.json({
      token,
      citizen: {
        id: account.id,
        fullName: account.fullName,
        phone: account.phone,
        email: account.email,
        selfieUrl: account.selfieUrl,
        verifiedAt: account.verifiedAt
      }
    });
  } catch {
    res.status(500).json({ error: 'Unable to verify credentials.' });
  }
});

citizenAuthRouter.post('/logout', requireRole('citizen'), (req: AuthenticatedRequest, res) => {
  if (req.auth?.jti) {
    revokeSessionToken(req.auth.jti);
  }
  res.json({ ok: true });
});
