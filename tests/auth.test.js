import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashPin,
  isValidPinHash,
  lockoutDelayMs,
  validatePin,
  verifyPin
} from '../src/security/pin.js';
import { createCsrfToken, csrfProtection } from '../src/middleware/csrf.js';
import { requireAuth } from '../src/middleware/require-auth.js';

// Keep PIN hashing tests realistic but avoid repeated expensive derivations.
test('PIN validation accepts only 6 to 12 decimal digits', () => {
  assert.equal(validatePin('123456'), true);
  assert.equal(validatePin('00123456'), true);
  assert.equal(validatePin('12345'), false);
  assert.equal(validatePin('1234567890123'), false);
  assert.equal(validatePin('12ab56'), false);
  assert.equal(validatePin(123456), false);
});

test('PIN hash is salted, structured and verifies correctly', async () => {
  const first = await hashPin('004821');
  const second = await hashPin('004821');
  assert.notEqual(first, second, 'independent PIN hashes should use different salts');
  assert.equal(isValidPinHash(first), true);
  assert.equal(await verifyPin('004821', first), true);
  assert.equal(await verifyPin('004822', first), false);
});

test('PIN verification rejects malformed hashes safely', async () => {
  assert.equal(isValidPinHash('not-a-hash'), false);
  assert.equal(await verifyPin('123456', 'not-a-hash'), false);
});

test('PIN lockout delay increases after repeated failures', () => {
  assert.equal(lockoutDelayMs(1), 0);
  assert.equal(lockoutDelayMs(4), 0);
  assert.equal(lockoutDelayMs(5), 30_000);
  assert.equal(lockoutDelayMs(6), 60_000);
  assert.equal(lockoutDelayMs(7), 120_000);
  assert.equal(lockoutDelayMs(8), 300_000);
  assert.equal(lockoutDelayMs(9), 600_000);
  assert.equal(lockoutDelayMs(10), 900_000);
});

test('CSRF token generator returns a high-entropy opaque token', () => {
  const token = createCsrfToken();
  assert.match(token, /^[A-Za-z0-9_-]{40,}$/);
  assert.notEqual(token, createCsrfToken());
});

test('CSRF protection rejects state-changing requests without a matching token', () => {
  const req = { method: 'POST', session: { csrfToken: 'expected-token' }, get: () => undefined };
  let nextCalled = false;
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  csrfProtection(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error.code, 'CSRF_TOKEN_INVALID');
});

test('CSRF protection accepts a matching token on same-origin requests', () => {
  const req = {
    method: 'POST',
    session: { csrfToken: 'expected-token' },
    get(name) { return name === 'x-csrf-token' ? 'expected-token' : undefined; },
    protocol: 'https'
  };
  let nextCalled = false;
  const res = { status() { return this; }, json() { return this; } };

  csrfProtection(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});

test('CSRF protection rejects a cross-origin request', () => {
  const req = {
    method: 'POST',
    session: { csrfToken: 'expected-token' },
    get(name) {
      if (name === 'x-csrf-token') return 'expected-token';
      if (name === 'origin') return 'https://attacker.example';
      if (name === 'host') return 'project-vault.example';
      return undefined;
    },
    protocol: 'https'
  };
  let nextCalled = false;
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };

  csrfProtection(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 403);
  assert.equal(res.body.error.code, 'CSRF_ORIGIN_REJECTED');
});

test('requireAuth rejects a request without an authenticated session', () => {
  const req = { session: { authenticated: false } };
  const res = {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
  let nextCalled = false;

  requireAuth(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('requireAuth accepts an authenticated session', () => {
  const req = { session: { authenticated: true } };
  const res = {};
  let nextCalled = false;
  requireAuth(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});
