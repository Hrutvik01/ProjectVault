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

test('GET project archives requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/archives`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('POST ZIP archive upload requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/archives?filename=assets.zip&title=Assets&folderId=root`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: Buffer.from('not an archive')
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET archive download requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/archives/507f1f77bcf86cd799439012/download`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('PATCH archive details requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/archives/507f1f77bcf86cd799439012`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Updated archive' })
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('DELETE archive requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/archives/507f1f77bcf86cd799439012`, {
    method: 'DELETE'
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});
