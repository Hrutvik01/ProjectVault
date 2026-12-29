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

test('GET /api/projects is private and rejects unauthenticated requests', async () => {
  const response = await fetch(`${baseUrl}/api/projects`);
  const body = await response.json();

  assert.equal(response.status, 401);
  assert.equal(body.success, false);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('project creation, editing, favorites and deletion endpoints require authentication', async () => {
  const projectId = '64b000000000000000000001';
  const requests = [
    { method: 'POST', path: '/api/projects', body: { name: 'Private project' } },
    { method: 'PATCH', path: `/api/projects/${projectId}`, body: { name: 'Renamed project' } },
    { method: 'PATCH', path: `/api/projects/${projectId}/favorite`, body: { isFavorite: true } },
    { method: 'DELETE', path: `/api/projects/${projectId}` }
  ];

  for (const request of requests) {
    const response = await fetch(`${baseUrl}${request.path}`, {
      method: request.method,
      headers: request.body ? { 'Content-Type': 'application/json' } : undefined,
      body: request.body ? JSON.stringify(request.body) : undefined
    });
    const body = await response.json();

    assert.equal(response.status, 401, `${request.method} ${request.path} must stay private`);
    assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
  }
});


test('folder list and folder mutations require an authenticated session', async () => {
  const projectId = '64b000000000000000000001';
  const folderId = '64b000000000000000000002';
  const requests = [
    { method: 'GET', path: `/api/projects/${projectId}/folders` },
    { method: 'POST', path: `/api/projects/${projectId}/folders`, body: { name: 'Research' } },
    { method: 'PATCH', path: `/api/projects/${projectId}/folders/${folderId}`, body: { name: 'Renamed' } },
    { method: 'DELETE', path: `/api/projects/${projectId}/folders/${folderId}` }
  ];

  for (const request of requests) {
    const response = await fetch(`${baseUrl}${request.path}`, {
      method: request.method,
      headers: request.body ? { 'Content-Type': 'application/json' } : undefined,
      body: request.body ? JSON.stringify(request.body) : undefined
    });
    const body = await response.json();
    assert.equal(response.status, 401, `${request.method} ${request.path} must stay private`);
    assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
  }
});
