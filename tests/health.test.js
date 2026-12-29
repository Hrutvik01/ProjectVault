import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'project-vault-test-session-secret-at-least-32-bytes';

const { default: app } = await import('../src/app.js');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  const address = server.address();
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test('GET /api/health returns the standard health response', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'ok');
  assert.equal(body.data.service, 'project-vault-api');
});

test('GET /healthz returns the Vercel health response', async () => {
  const response = await fetch(`${baseUrl}/healthz`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body, { status: 'ok' });
});

test('unknown API routes are private until an authenticated session exists', async () => {
  const response = await fetch(`${baseUrl}/api/not-a-route`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET /api/health/database safely reports missing MongoDB configuration', async () => {
  const previousUri = process.env.MONGODB_URI;
  delete process.env.MONGODB_URI;
  try {
    const response = await fetch(`${baseUrl}/api/health/database`);
    const body = await response.json();
    assert.equal(response.status, 503);
    assert.equal(body.success, false);
    assert.equal(body.data.status, 'not_configured');
    assert.equal(body.error.code, 'DATABASE_NOT_CONFIGURED');
  } finally {
    if (previousUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previousUri;
  }
});

test('GET /login is public and serves the PIN entry page', async () => {
  const response = await fetch(`${baseUrl}/login`);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /Enter your workspace PIN/);
});

test('GET / redirects unauthenticated visitors to the login page', async () => {
  const response = await fetch(`${baseUrl}/`, { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), '/login');
});

test('GET /api/auth/session reports an unauthenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/auth/session`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.data.authenticated, false);
});

test('GET /api/auth/csrf creates a token for the login session', async () => {
  const response = await fetch(`${baseUrl}/api/auth/csrf`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.match(body.data.csrfToken, /^[A-Za-z0-9_-]{40,}$/);
});
