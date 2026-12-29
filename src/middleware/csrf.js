import { randomBytes, timingSafeEqual } from 'node:crypto';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function createCsrfToken() {
  return randomBytes(32).toString('base64url');
}

function safeEqual(left, right) {
  if (typeof left !== 'string' || typeof right !== 'string') return false;
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

function hasSameOrigin(req) {
  const origin = req.get('origin');
  if (!origin) return true;

  try {
    const parsed = new URL(origin);
    const expected = `${req.protocol}://${req.get('host')}`;
    return parsed.origin === expected;
  } catch {
    return false;
  }
}

export function csrfProtection(req, res, next) {
  if (SAFE_METHODS.has(req.method)) return next();

  if (!hasSameOrigin(req)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CSRF_ORIGIN_REJECTED',
        message: 'The request origin was not accepted.'
      }
    });
  }

  const supplied = req.get('x-csrf-token');
  const expected = req.session?.csrfToken;

  if (!safeEqual(supplied, expected)) {
    return res.status(403).json({
      success: false,
      error: {
        code: 'CSRF_TOKEN_INVALID',
        message: 'Refresh the page and try again.'
      }
    });
  }

  return next();
}
