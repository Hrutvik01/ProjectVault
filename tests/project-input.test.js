import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROJECT_COLOR_DEFAULT,
  PROJECT_ICON_KEYS,
  validateProjectPayload
} from '../src/validators/project-input.js';

test('project creation trims the name and applies safe defaults', () => {
  const result = validateProjectPayload({ name: '  RUVIA AI LAB  ' });

  assert.equal(result.valid, true);
  assert.deepEqual(result.values, {
    name: 'RUVIA AI LAB',
    description: '',
    icon: 'folder',
    color: PROJECT_COLOR_DEFAULT,
    status: 'ACTIVE',
    progress: 0
  });
  assert.deepEqual(result.errors, {});
});

test('project creation rejects a missing or blank name', () => {
  assert.equal(validateProjectPayload({}).valid, false);
  assert.equal(validateProjectPayload({ name: '   ' }).errors.name, 'Project name cannot be empty.');
});

test('project names are limited to 120 characters', () => {
  const result = validateProjectPayload({ name: 'x'.repeat(121) });
  assert.equal(result.valid, false);
  assert.match(result.errors.name, /120 characters/);
});

test('project descriptions are limited to 1000 characters', () => {
  const result = validateProjectPayload({ name: 'Valid', description: 'x'.repeat(1001) });
  assert.equal(result.valid, false);
  assert.match(result.errors.description, /1,000 characters/);
});

test('project icon must be one of the supported icon keys', () => {
  assert.equal(validateProjectPayload({ name: 'Valid', icon: PROJECT_ICON_KEYS[1] }).valid, true);
  assert.equal(validateProjectPayload({ name: 'Valid', icon: '<script>' }).valid, false);
});

test('project accent color accepts only three- or six-digit hex values', () => {
  assert.equal(validateProjectPayload({ name: 'Valid', color: '#abc' }).valid, true);
  assert.equal(validateProjectPayload({ name: 'Valid', color: '#91A7B4' }).valid, true);
  assert.equal(validateProjectPayload({ name: 'Valid', color: 'red' }).valid, false);
  assert.equal(validateProjectPayload({ name: 'Valid', color: 'url(javascript:alert(1))' }).valid, false);
});

test('partial project updates accept only editable fields', () => {
  const result = validateProjectPayload({ description: '  A short description  ' }, { partial: true });
  assert.equal(result.valid, true);
  assert.deepEqual(result.values, { description: 'A short description' });
});

test('partial project updates reject empty payloads and server-owned fields', () => {
  assert.equal(validateProjectPayload({}, { partial: true }).valid, false);
  const result = validateProjectPayload({ projectNumber: 500, deletedAt: null }, { partial: true });
  assert.equal(result.valid, false);
  assert.ok(result.errors._form);
});

test('project input must be a JSON object', () => {
  assert.equal(validateProjectPayload(null).valid, false);
  assert.equal(validateProjectPayload(['not', 'an', 'object']).valid, false);
});
