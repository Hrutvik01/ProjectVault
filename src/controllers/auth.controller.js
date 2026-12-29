import WorkspaceSecurity from '../models/workspace-security.model.js';
import { connectToDatabase } from '../database/connection.js';
import {
  hashPin,
  isValidPinHash,
  lockoutDelayMs,
  validatePin,
  verifyPin
} from '../security/pin.js';
import { createCsrfToken } from '../middleware/csrf.js';
import { SESSION_COOKIE_NAME } from '../security/session.js';

const PRIMARY_KEY = 'primary';
let securityIndexesPromise;

async function ensureSecurityIndexes() {
  if (!securityIndexesPromise) {
    securityIndexesPromise = WorkspaceSecurity.createIndexes().catch((error) => {
      securityIndexesPromise = undefined;
      throw error;
    });
  }
  await securityIndexesPromise;
}

class AuthSetupError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'AuthSetupError';
    this.code = code;
  }
}

async function getOrInitializeSecurityRecord() {
  await connectToDatabase();
  await ensureSecurityIndexes();

  let record = await WorkspaceSecurity.findOne({ key: PRIMARY_KEY }).select('+pinHash');
  if (record) return record;

  const initialHash = process.env.INITIAL_PIN_HASH?.trim();
  if (!isValidPinHash(initialHash)) {
    throw new AuthSetupError(
      'Initial PIN setup is not configured. Add INITIAL_PIN_HASH to the server environment.',
      'AUTH_NOT_INITIALIZED'
    );
  }

  try {
    await WorkspaceSecurity.updateOne(
      { key: PRIMARY_KEY },
      {
        $setOnInsert: {
          key: PRIMARY_KEY,
          pinHash: initialHash,
          failedAttempts: 0,
          lockedUntil: null,
          lastLoginAt: null,
          pinChangedAt: null
        }
      },
      { upsert: true, runValidators: true }
    );
  } catch (error) {
    // A concurrent first request may win the unique-key upsert race.
    if (error?.code !== 11000) throw error;
  }

  record = await WorkspaceSecurity.findOne({ key: PRIMARY_KEY }).select('+pinHash');
  if (!record) throw new AuthSetupError('Workspace security could not be initialized.', 'AUTH_NOT_INITIALIZED');
  return record;
}

function sendGenericFailure(res) {
  return res.status(401).json({
    success: false,
    error: {
      code: 'INVALID_PIN',
      message: 'The PIN was not accepted.'
    }
  });
}

function saveSession(session) {
  return new Promise((resolve, reject) => {
    session.save((error) => error ? reject(error) : resolve());
  });
}

function regenerateSession(session) {
  return new Promise((resolve, reject) => {
    session.regenerate((error) => error ? reject(error) : resolve());
  });
}

function destroySession(session) {
  return new Promise((resolve, reject) => {
    session.destroy((error) => error ? reject(error) : resolve());
  });
}

function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
}

export async function issueCsrfToken(req, res, next) {
  try {
    if (!req.session.csrfToken) req.session.csrfToken = createCsrfToken();
    await saveSession(req.session);
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({ success: true, data: { csrfToken: req.session.csrfToken } });
  } catch (error) {
    return next(error);
  }
}

export async function getSessionStatus(req, res) {
  res.set('Cache-Control', 'no-store');
  return res.status(200).json({
    success: true,
    data: { authenticated: req.session?.authenticated === true }
  });
}

export async function unlockWorkspace(req, res, next) {
  try {
    const pin = typeof req.body?.pin === 'string' ? req.body.pin : '';
    if (!validatePin(pin)) {
      return res.status(400).json({
        success: false,
        error: { code: 'PIN_FORMAT_INVALID', message: 'Enter a PIN containing 6 to 12 digits.' }
      });
    }

    const security = await getOrInitializeSecurityRecord();
    const now = Date.now();
    if (security.lockedUntil && security.lockedUntil.getTime() > now) {
      const retryAfterSeconds = Math.ceil((security.lockedUntil.getTime() - now) / 1000);
      res.set('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        error: {
          code: 'AUTH_TEMPORARILY_LOCKED',
          message: 'Too many unsuccessful attempts. Try again later.',
          retryAfterSeconds
        }
      });
    }

    const valid = await verifyPin(pin, security.pinHash);
    if (!valid) {
      const updated = await WorkspaceSecurity.findOneAndUpdate(
        { key: PRIMARY_KEY },
        { $inc: { failedAttempts: 1 } },
        { returnDocument: 'after' }
      );
      const delay = lockoutDelayMs(updated?.failedAttempts ?? 1);
      if (delay > 0) {
        const lockUntil = new Date(Date.now() + delay);
        await WorkspaceSecurity.updateOne(
          {
            key: PRIMARY_KEY,
            $or: [
              { lockedUntil: null },
              { lockedUntil: { $lt: lockUntil } }
            ]
          },
          { $set: { lockedUntil: lockUntil } }
        );
        const retryAfterSeconds = Math.ceil(delay / 1000);
        res.set('Retry-After', String(retryAfterSeconds));
        return res.status(429).json({
          success: false,
          error: {
            code: 'AUTH_TEMPORARILY_LOCKED',
            message: 'Too many unsuccessful attempts. Try again later.',
            retryAfterSeconds
          }
        });
      }
      return sendGenericFailure(res);
    }

    await WorkspaceSecurity.updateOne(
      { key: PRIMARY_KEY },
      { $set: { failedAttempts: 0, lockedUntil: null, lastLoginAt: new Date() } }
    );

    await regenerateSession(req.session);
    req.session.authenticated = true;
    req.session.authenticatedAt = new Date().toISOString();
    req.session.csrfToken = createCsrfToken();
    await saveSession(req.session);

    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      data: { authenticated: true, redirectTo: '/' },
      csrfToken: req.session.csrfToken,
      message: 'Project Vault is unlocked.'
    });
  } catch (error) {
    if (error instanceof AuthSetupError) {
      return res.status(503).json({
        success: false,
        error: { code: error.code, message: error.message }
      });
    }
    return next(error);
  }
}

export async function logoutWorkspace(req, res, next) {
  try {
    await destroySession(req.session);
    clearSessionCookie(res);
    return res.status(200).json({ success: true, message: 'You have been logged out.' });
  } catch (error) {
    return next(error);
  }
}

export async function changeWorkspacePin(req, res, next) {
  try {
    const currentPin = typeof req.body?.currentPin === 'string' ? req.body.currentPin : '';
    const newPin = typeof req.body?.newPin === 'string' ? req.body.newPin : '';

    if (!validatePin(currentPin) || !validatePin(newPin)) {
      return res.status(400).json({
        success: false,
        error: { code: 'PIN_FORMAT_INVALID', message: 'Current and new PINs must contain 6 to 12 digits.' }
      });
    }
    if (currentPin === newPin) {
      return res.status(400).json({
        success: false,
        error: { code: 'PIN_UNCHANGED', message: 'Choose a different new PIN.' }
      });
    }

    const security = await getOrInitializeSecurityRecord();
    if (!(await verifyPin(currentPin, security.pinHash))) return sendGenericFailure(res);

    const nextHash = await hashPin(newPin);
    await WorkspaceSecurity.updateOne(
      { key: PRIMARY_KEY },
      {
        $set: {
          pinHash: nextHash,
          failedAttempts: 0,
          lockedUntil: null,
          pinChangedAt: new Date()
        }
      }
    );

    // Invalidate sessions on every device after a credential change.
    await new Promise((resolve, reject) => {
      req.sessionStore.clear((error) => error ? reject(error) : resolve());
    });
    clearSessionCookie(res);

    return res.status(200).json({
      success: true,
      data: { authenticated: false, redirectTo: '/login' },
      message: 'PIN changed. Unlock again on this device and other devices.'
    });
  } catch (error) {
    if (error instanceof AuthSetupError) {
      return res.status(503).json({
        success: false,
        error: { code: error.code, message: error.message }
      });
    }
    return next(error);
  }
}
