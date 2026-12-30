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
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (!server) return;
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('GET workspace search requires an authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/search?q=project`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET favorites requires an authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/favorites`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('PATCH resource favorite requires an authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/resources/507f1f77bcf86cd799439012/favorite`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ isFavorite: true })
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});
