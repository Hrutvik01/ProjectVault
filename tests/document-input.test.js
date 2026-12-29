import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDocumentType,
  normalizeDocumentFolderId,
  sanitizeOriginalFilename,
  validateDocumentUpload,
  MAX_DOCUMENT_BYTES_LIMIT
} from '../src/validators/document-input.js';

const validFields = {
  title: 'Project brief',
  description: 'Approved project brief'
};

function pdfBuffer() {
  return Buffer.from('%PDF-1.7\n% Project Vault test fixture\n', 'utf8');
}

function docxBuffer() {
  return Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00]);
}

test('document filename sanitizer removes path traversal and control characters', () => {
  assert.equal(sanitizeOriginalFilename('C:\\temp\\..\\brief.pdf'), 'brief.pdf');
  assert.equal(sanitizeOriginalFilename('../folder/report\n.txt'), 'report.txt');
});

test('document type allowlist accepts PDF, DOCX and TXT only', () => {
  assert.equal(getDocumentType('paper.PDF').label, 'PDF');
  assert.equal(getDocumentType('notes.docx').label, 'DOCX');
  assert.equal(getDocumentType('readme.txt').label, 'TXT');
  assert.equal(getDocumentType('old.doc'), null);
});

test('document validator accepts a PDF with a PDF signature', () => {
  const result = validateDocumentUpload({ filename: 'brief.pdf', ...validFields, buffer: pdfBuffer() });
  assert.equal(result.valid, true);
  assert.equal(result.values.mimeType, 'application/pdf');
});

test('document validator accepts a DOCX ZIP signature', () => {
  const result = validateDocumentUpload({ filename: 'brief.docx', ...validFields, buffer: docxBuffer() });
  assert.equal(result.valid, true);
  assert.match(result.values.mimeType, /officedocument/);
});

test('document validator accepts valid UTF-8 TXT content', () => {
  const result = validateDocumentUpload({ filename: 'notes.txt', ...validFields, buffer: Buffer.from('Project notes — approved', 'utf8') });
  assert.equal(result.valid, true);
  assert.match(result.values.mimeType, /^text\/plain/);
});

test('document validator rejects unsupported file extensions', () => {
  const result = validateDocumentUpload({ filename: 'brief.doc', ...validFields, buffer: Buffer.from('text') });
  assert.equal(result.valid, false);
  assert.match(result.errors.filename, /Only PDF, DOCX and TXT/);
});

test('document validator rejects a PDF without the expected signature', () => {
  const result = validateDocumentUpload({ filename: 'fake.pdf', ...validFields, buffer: Buffer.from('not a pdf') });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /valid PDF/);
});

test('document validator rejects a DOCX without a ZIP signature', () => {
  const result = validateDocumentUpload({ filename: 'fake.docx', ...validFields, buffer: Buffer.from('not a docx') });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /valid DOCX/);
});

test('document validator rejects invalid UTF-8 and NUL bytes in TXT files', () => {
  const invalidUtf8 = validateDocumentUpload({ filename: 'bad.txt', ...validFields, buffer: Buffer.from([0xc3, 0x28]) });
  const nulText = validateDocumentUpload({ filename: 'bad.txt', ...validFields, buffer: Buffer.from([0x61, 0x00, 0x62]) });
  assert.equal(invalidUtf8.valid, false);
  assert.equal(nulText.valid, false);
});

test('document validator rejects empty files', () => {
  const result = validateDocumentUpload({ filename: 'empty.txt', ...validFields, buffer: Buffer.alloc(0) });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /non-empty/);
});

test('document validator enforces the 4 MB upload limit', () => {
  const result = validateDocumentUpload({
    filename: 'large.txt', ...validFields,
    buffer: Buffer.alloc(MAX_DOCUMENT_BYTES_LIMIT + 1, 0x61)
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /4 MB or smaller/);
});

test('document validator requires a title and enforces metadata limits', () => {
  const missingTitle = validateDocumentUpload({ filename: 'a.pdf', title: '', description: '', buffer: pdfBuffer() });
  const longTitle = validateDocumentUpload({ filename: 'a.pdf', title: 'x'.repeat(201), description: '', buffer: pdfBuffer() });
  const longDescription = validateDocumentUpload({ filename: 'a.pdf', title: 'Okay', description: 'x'.repeat(2001), buffer: pdfBuffer() });
  assert.equal(missingTitle.valid, false);
  assert.equal(longTitle.valid, false);
  assert.equal(longDescription.valid, false);
  assert.ok(missingTitle.errors.title);
  assert.ok(longTitle.errors.title);
  assert.ok(longDescription.errors.description);
});


test('document upload destination maps project root to a null folder reference', () => {
  assert.deepEqual(normalizeDocumentFolderId('root'), { valid: true, folderId: null });
  assert.deepEqual(normalizeDocumentFolderId(undefined), { valid: true, folderId: null });
  assert.deepEqual(normalizeDocumentFolderId(''), { valid: true, folderId: null });
});

test('document upload destination accepts a valid MongoDB folder identifier', () => {
  const folderId = '507f1f77bcf86cd799439011';
  assert.deepEqual(normalizeDocumentFolderId(folderId), { valid: true, folderId });
});

test('document upload destination rejects malformed folder identifiers', () => {
  assert.deepEqual(normalizeDocumentFolderId('not-a-folder-id'), { valid: false, folderId: null });
  assert.deepEqual(normalizeDocumentFolderId(123), { valid: false, folderId: null });
});
