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

test('GET project AI chats requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/chats`);
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('POST AI conversation requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/chats`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform: 'CHATGPT', conversationUrl: 'https://chatgpt.com/c/example', title: 'Test', folderId: 'root' })
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('PATCH AI conversation requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/chats/507f1f77bcf86cd799439012`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Updated conversation' })
  });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});

test('DELETE AI conversation requires an authenticated workspace session', async () => {
  const response = await fetch(`${baseUrl}/api/projects/507f1f77bcf86cd799439011/chats/507f1f77bcf86cd799439012`, { method: 'DELETE' });
  const body = await response.json();
  assert.equal(response.status, 401);
  assert.equal(body.error.code, 'AUTHENTICATION_REQUIRED');
});
