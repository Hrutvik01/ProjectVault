import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeHttpUrl,
  normalizeLinkFolderId,
  validateLinkInput
} from '../src/validators/link-input.js';

const valid = { title: 'Project documentation', description: 'Architecture and API reference', url: 'https://docs.example.com/guide' };

test('link URL normalizer accepts HTTP and HTTPS and derives the hostname', () => {
  assert.deepEqual(normalizeHttpUrl('https://Docs.Example.com/guide'), {
    valid: true,
    url: 'https://docs.example.com/guide',
    domain: 'docs.example.com'
  });
  assert.equal(normalizeHttpUrl('http://example.com').valid, true);
});

test('link URL normalizer rejects non-web protocols', () => {
  for (const url of ['javascript:alert(1)', 'data:text/html,hello', 'file:///C:/secret.txt', 'ftp://example.com']) {
    assert.equal(normalizeHttpUrl(url).valid, false, url);
  }
});

test('link URL normalizer rejects missing, malformed, overlong and credential-bearing URLs', () => {
  assert.equal(normalizeHttpUrl('').valid, false);
  assert.equal(normalizeHttpUrl('not a URL').valid, false);
  assert.equal(normalizeHttpUrl(`https://${'a'.repeat(2050)}.com`).valid, false);
  assert.equal(normalizeHttpUrl('https://user:password@example.com').valid, false);
});

test('link URL normalizer rejects control characters', () => {
  assert.equal(normalizeHttpUrl('https://example.com/\npath').valid, false);
});

test('link validator trims title and description and returns a normalized URL', () => {
  const result = validateLinkInput({ ...valid, title: '  Project docs  ', description: '  Useful reference  ' });
  assert.equal(result.valid, true);
  assert.equal(result.values.title, 'Project docs');
  assert.equal(result.values.description, 'Useful reference');
  assert.equal(result.values.domain, 'docs.example.com');
});

test('link validator requires a title and a valid HTTP or HTTPS URL', () => {
  const result = validateLinkInput({ title: '', description: '', url: 'javascript:alert(1)' });
  assert.equal(result.valid, false);
  assert.ok(result.errors.title);
  assert.ok(result.errors.url);
});

test('link validator enforces title and description limits', () => {
  const longTitle = validateLinkInput({ ...valid, title: 'x'.repeat(201) });
  const longDescription = validateLinkInput({ ...valid, description: 'x'.repeat(2001) });
  assert.ok(longTitle.errors.title);
  assert.ok(longDescription.errors.description);
});

test('link folder normalization maps the project root to null', () => {
  assert.deepEqual(normalizeLinkFolderId('root'), { valid: true, folderId: null });
  assert.deepEqual(normalizeLinkFolderId(undefined), { valid: true, folderId: null });
  assert.deepEqual(normalizeLinkFolderId(''), { valid: true, folderId: null });
});

test('link folder normalization accepts ObjectIds and rejects malformed identifiers', () => {
  const id = '507f1f77bcf86cd799439011';
  assert.deepEqual(normalizeLinkFolderId(id), { valid: true, folderId: id });
  assert.deepEqual(normalizeLinkFolderId('not-a-folder'), { valid: false, folderId: null });
});
