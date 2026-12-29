import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { extractDocxPreviewText } from '../src/services/document-preview.js';

const fixturePath = fileURLToPath(new URL('./fixtures/document-preview-fixture.docx', import.meta.url));

test('DOCX preview extracts readable text without producing imported HTML', async () => {
  const buffer = await readFile(fixturePath);
  const text = await extractDocxPreviewText(buffer);
  assert.match(text, /Project Vault DOCX preview fixture/);
  assert.match(text, /This content is shown as plain text/);
  assert.equal(text.includes('<script'), false);
});

test('DOCX preview rejects an empty or non-buffer input', async () => {
  await assert.rejects(() => extractDocxPreviewText('not a buffer'), /non-empty DOCX buffer/);
  await assert.rejects(() => extractDocxPreviewText(Buffer.alloc(0)), /non-empty DOCX buffer/);
});
