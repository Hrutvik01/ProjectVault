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

test('GET project documents requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/documents`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('POST document upload requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/documents?filename=brief.pdf&title=Brief&folderId=root`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: Buffer.from('%PDF-1.7')
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET recent documents requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/documents/recent`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('GET document preview requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/documents/507f1f77bcf86cd799439012/preview`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});
