import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_NOTE_CONTENT_LENGTH,
  normalizeNoteFolderId,
  validateNoteInput
} from '../src/validators/note-input.js';

const validNote = {
  title: 'API decisions',
  description: 'Initial architecture notes',
  content: '# API decisions\nUse resource routes.',
  contentFormat: 'MARKDOWN'
};

test('note validator accepts Markdown content and preserves its whitespace', () => {
  const result = validateNoteInput(validNote);
  assert.equal(result.valid, true);
  assert.equal(result.values.content, validNote.content);
  assert.equal(result.values.contentFormat, 'MARKDOWN');
});

test('note validator accepts plain-text content', () => {
  const result = validateNoteInput({ ...validNote, contentFormat: 'PLAIN_TEXT' });
  assert.equal(result.valid, true);
  assert.equal(result.values.contentFormat, 'PLAIN_TEXT');
});

test('note validator trims title and description but not note content', () => {
  const result = validateNoteInput({ ...validNote, title: '  Title  ', description: '  Summary  ', content: '  keep this  ' });
  assert.equal(result.values.title, 'Title');
  assert.equal(result.values.description, 'Summary');
  assert.equal(result.values.content, '  keep this  ');
});

test('note validator requires a title', () => {
  const result = validateNoteInput({ ...validNote, title: '   ' });
  assert.equal(result.valid, false);
  assert.match(result.errors.title, /required/);
});

test('note validator enforces title and description limits', () => {
  const longTitle = validateNoteInput({ ...validNote, title: 'x'.repeat(201) });
  const longDescription = validateNoteInput({ ...validNote, description: 'x'.repeat(2001) });
  assert.ok(longTitle.errors.title);
  assert.ok(longDescription.errors.description);
});

test('note validator requires textual description and content', () => {
  const badDescription = validateNoteInput({ ...validNote, description: 123 });
  const badContent = validateNoteInput({ ...validNote, content: 123 });
  assert.ok(badDescription.errors.description);
  assert.ok(badContent.errors.content);
});

test('note validator allows empty content but enforces the 50,000 character limit', () => {
  const empty = validateNoteInput({ ...validNote, content: '' });
  const long = validateNoteInput({ ...validNote, content: 'x'.repeat(MAX_NOTE_CONTENT_LENGTH + 1) });
  assert.equal(empty.valid, true);
  assert.match(long.errors.content, /50,000 characters/);
});

test('note validator rejects unsupported content formats', () => {
  const result = validateNoteInput({ ...validNote, contentFormat: 'HTML' });
  assert.equal(result.valid, false);
  assert.match(result.errors.contentFormat, /Markdown or plain text/);
});

test('note folder destination maps project root to null', () => {
  assert.deepEqual(normalizeNoteFolderId('root'), { valid: true, folderId: null });
  assert.deepEqual(normalizeNoteFolderId(undefined), { valid: true, folderId: null });
  assert.deepEqual(normalizeNoteFolderId(''), { valid: true, folderId: null });
});

test('note folder destination accepts valid IDs and rejects malformed IDs', () => {
  assert.deepEqual(normalizeNoteFolderId('507f1f77bcf86cd799439011'), {
    valid: true, folderId: '507f1f77bcf86cd799439011'
  });
  assert.equal(normalizeNoteFolderId('invalid').valid, false);
});
