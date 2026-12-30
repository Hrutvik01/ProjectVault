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

const projectId = '507f1f77bcf86cd799439011';
const noteId = '507f1f77bcf86cd799439012';

async function assertAuthenticationRequired(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, options);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
}

test('GET project notes requires an authenticated workspace session', async () => {
  await assertAuthenticationRequired(`/api/projects/${projectId}/notes`);
});

test('POST project note requires an authenticated workspace session', async () => {
  await assertAuthenticationRequired(`/api/projects/${projectId}/notes`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'A note', content: 'Private content' })
  });
});

test('GET note details requires an authenticated workspace session', async () => {
  await assertAuthenticationRequired(`/api/projects/${projectId}/notes/${noteId}`);
});

test('GET note export requires an authenticated workspace session', async () => {
  await assertAuthenticationRequired(`/api/projects/${projectId}/notes/${noteId}/export`);
});

test('PATCH note details requires an authenticated workspace session', async () => {
  await assertAuthenticationRequired(`/api/projects/${projectId}/notes/${noteId}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Updated note' })
  });
});

test('DELETE note requires an authenticated workspace session', async () => {
  await assertAuthenticationRequired(`/api/projects/${projectId}/notes/${noteId}`, { method: 'DELETE' });
});
