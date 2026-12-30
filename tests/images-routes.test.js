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
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test('GET project images requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/images`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('POST image upload requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/images?filename=screen.png&title=Screen&folderId=root`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET image preview requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/images/507f1f77bcf86cd799439012/preview`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET image download requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/images/507f1f77bcf86cd799439012/download`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('PATCH image details requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/images/507f1f77bcf86cd799439012`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Renamed image' })
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('DELETE image requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/images/507f1f77bcf86cd799439012`, { method: 'DELETE' });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});
