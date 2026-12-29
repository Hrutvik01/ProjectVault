import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFolderPayload } from '../src/validators/folder-input.js';

const validId = '64b000000000000000000001';

test('folder creation trims names and defaults to the project root', () => {
  const result = validateFolderPayload({ name: '  Research  ' });
  assert.equal(result.valid, true);
  assert.deepEqual(result.values, { name: 'Research', parentFolderId: null });
});

test('folder creation accepts a valid parent folder id', () => {
  const result = validateFolderPayload({ name: 'Notes', parentFolderId: validId });
  assert.equal(result.valid, true);
  assert.equal(result.values.parentFolderId, validId);
});

test('folder names cannot be blank', () => {
  assert.equal(validateFolderPayload({ name: '   ' }).valid, false);
});

test('folder names are limited to 120 characters', () => {
  assert.ok(validateFolderPayload({ name: 'a'.repeat(121) }).errors.name);
});

test('folder names reject file-system reserved characters', () => {
  for (const name of ['a/b', 'a\\b', 'a?b', 'a:b', '.', '..']) {
    assert.ok(validateFolderPayload({ name }).errors.name, `Expected ${name} to be rejected`);
  }
});

test('folder parent must be null or a 24-character Mongo identifier', () => {
  assert.ok(validateFolderPayload({ name: 'Research', parentFolderId: 'not-an-id' }).errors.parentFolderId);
  assert.equal(validateFolderPayload({ name: 'Research', parentFolderId: null }).valid, true);
});

test('folder input rejects server-owned and unknown fields', () => {
  const result = validateFolderPayload({ name: 'Research', ancestorIds: [] });
  assert.equal(result.valid, false);
  assert.ok(result.errors._form);
});

test('partial folder updates accept a rename only', () => {
  const result = validateFolderPayload({ name: '  New name  ' }, { partial: true });
  assert.equal(result.valid, true);
  assert.deepEqual(result.values, { name: 'New name' });
});

test('partial folder updates accept moving to the project root', () => {
  const result = validateFolderPayload({ parentFolderId: null }, { partial: true });
  assert.equal(result.valid, true);
  assert.deepEqual(result.values, { parentFolderId: null });
});

test('partial folder updates reject an empty payload', () => {
  assert.equal(validateFolderPayload({}, { partial: true }).valid, false);
});
