import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';

process.env.NODE_ENV = 'test';
process.env.SESSION_SECRET = 'project-vault-test-session-secret-at-least-32-bytes';

const { default: app } = await import('../src/app.js');
const { updateWorkspaceSettings } = await import('../src/controllers/settings.controller.js');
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

test('GET workspace settings requires an authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/settings`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('PATCH workspace settings requires an authenticated session', async () => {
  const response = await fetch(`${baseUrl}/api/settings`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ theme: 'dark' })
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});


function mockResponse() {
  return {
    statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

test('settings validation rejects unsupported theme values without database access', async () => {
  const response = mockResponse();
  await updateWorkspaceSettings({ body: { theme: 'neon' } }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error.code, 'SETTINGS_VALIDATION_FAILED');
});

test('settings validation rejects unknown preference fields without database access', async () => {
  const response = mockResponse();
  await updateWorkspaceSettings({ body: { deleteWorkspace: true } }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error.code, 'SETTINGS_VALIDATION_FAILED');
});

test('settings validation rejects unsupported default landing views', async () => {
  const response = mockResponse();
  await updateWorkspaceSettings({ body: { defaultView: 'deleted-items' } }, response);
  assert.equal(response.statusCode, 400);
  assert.equal(response.body.error.code, 'SETTINGS_VALIDATION_FAILED');
});
