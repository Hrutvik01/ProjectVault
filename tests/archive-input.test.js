import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getArchiveType,
  hasZipStructure,
  normalizeArchiveFolderId,
  sanitizeArchiveFilename,
  validateArchiveUpload,
  MAX_ARCHIVE_BYTES_LIMIT
} from '../src/validators/archive-input.js';

const validFields = { title: 'Project assets', description: 'Source files and deliverables' };

function zipFixture() {
  const fileName = Buffer.from('readme.txt', 'utf8');
  const contents = Buffer.from('Project Vault archive fixture', 'utf8');

  const local = Buffer.alloc(30);
  local.write('PK\x03\x04', 0, 'binary');
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0, 6);
  local.writeUInt16LE(0, 8);
  local.writeUInt16LE(0, 10);
  local.writeUInt16LE(0, 12);
  local.writeUInt32LE(0, 14);
  local.writeUInt32LE(contents.length, 18);
  local.writeUInt32LE(contents.length, 22);
  local.writeUInt16LE(fileName.length, 26);
  local.writeUInt16LE(0, 28);

  const central = Buffer.alloc(46);
  central.write('PK\x01\x02', 0, 'binary');
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0, 8);
  central.writeUInt16LE(0, 10);
  central.writeUInt16LE(0, 12);
  central.writeUInt16LE(0, 14);
  central.writeUInt32LE(0, 16);
  central.writeUInt32LE(contents.length, 20);
  central.writeUInt32LE(contents.length, 24);
  central.writeUInt16LE(fileName.length, 28);
  central.writeUInt16LE(0, 30);
  central.writeUInt16LE(0, 32);
  central.writeUInt16LE(0, 34);
  central.writeUInt16LE(0, 36);
  central.writeUInt32LE(0, 38);
  central.writeUInt32LE(0, 42);

  const localRecord = Buffer.concat([local, fileName, contents]);
  const centralOffset = localRecord.length;
  const centralRecord = Buffer.concat([central, fileName]);

  const end = Buffer.alloc(22);
  end.write('PK\x05\x06', 0, 'binary');
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(1, 8);
  end.writeUInt16LE(1, 10);
  end.writeUInt32LE(centralRecord.length, 12);
  end.writeUInt32LE(centralOffset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([localRecord, centralRecord, end]);
}

test('archive filename sanitizer removes path traversal and control characters', () => {
  assert.equal(sanitizeArchiveFilename('C:\\temp\\..\\assets.zip'), 'assets.zip');
  assert.equal(sanitizeArchiveFilename('../folder/source\n.zip'), 'source.zip');
});

test('archive type allowlist accepts ZIP only', () => {
  assert.equal(getArchiveType('Assets.ZIP').label, 'ZIP');
  assert.equal(getArchiveType('backup.rar'), null);
  assert.equal(getArchiveType('backup.7z'), null);
  assert.equal(getArchiveType('notes.txt'), null);
});

test('ZIP structure validator accepts a complete ZIP archive', () => {
  assert.equal(hasZipStructure(zipFixture()), true);
  const result = validateArchiveUpload({
    filename: 'assets.zip', ...validFields, buffer: zipFixture()
  });
  assert.equal(result.valid, true);
  assert.equal(result.values.mimeType, 'application/zip');
});

test('ZIP structure validator accepts a valid empty ZIP archive', () => {
  const emptyZip = Buffer.alloc(22);
  emptyZip.write('PK\x05\x06', 0, 'binary');
  assert.equal(hasZipStructure(emptyZip), true);
});

test('archive validator rejects unsupported extensions and renamed text files', () => {
  const unsupported = validateArchiveUpload({ filename: 'assets.rar', ...validFields, buffer: zipFixture() });
  const renamedText = validateArchiveUpload({ filename: 'assets.zip', ...validFields, buffer: Buffer.from('not a zip') });
  assert.equal(unsupported.valid, false);
  assert.match(unsupported.errors.filename, /Only ZIP/);
  assert.equal(renamedText.valid, false);
  assert.match(renamedText.errors.file, /valid ZIP archive/);
});

test('archive validator rejects truncated ZIP archives', () => {
  const truncated = zipFixture().subarray(0, 42);
  assert.equal(hasZipStructure(truncated), false);
  const result = validateArchiveUpload({ filename: 'partial.zip', ...validFields, buffer: truncated });
  assert.equal(result.valid, false);
});

test('archive validator rejects empty buffers', () => {
  const result = validateArchiveUpload({ filename: 'empty.zip', ...validFields, buffer: Buffer.alloc(0) });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /non-empty/);
});

test('archive validator enforces the 4 MB limit', () => {
  const result = validateArchiveUpload({
    filename: 'large.zip', ...validFields,
    buffer: Buffer.alloc(MAX_ARCHIVE_BYTES_LIMIT + 1, 0x61)
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /4 MB or smaller/);
});

test('archive validator requires title and enforces metadata limits', () => {
  const missingTitle = validateArchiveUpload({ filename: 'a.zip', title: '', description: '', buffer: zipFixture() });
  const longTitle = validateArchiveUpload({ filename: 'a.zip', title: 'x'.repeat(201), description: '', buffer: zipFixture() });
  const longDescription = validateArchiveUpload({ filename: 'a.zip', title: 'Okay', description: 'x'.repeat(2001), buffer: zipFixture() });
  assert.ok(missingTitle.errors.title);
  assert.ok(longTitle.errors.title);
  assert.ok(longDescription.errors.description);
});

test('archive folder destination maps project root to null', () => {
  assert.deepEqual(normalizeArchiveFolderId('root'), { valid: true, folderId: null });
  assert.deepEqual(normalizeArchiveFolderId(undefined), { valid: true, folderId: null });
  assert.deepEqual(normalizeArchiveFolderId(''), { valid: true, folderId: null });
});

test('archive folder destination accepts valid IDs and rejects malformed IDs', () => {
  const folderId = '507f1f77bcf86cd799439011';
  assert.deepEqual(normalizeArchiveFolderId(folderId), { valid: true, folderId });
  assert.deepEqual(normalizeArchiveFolderId('not-a-folder'), { valid: false, folderId: null });
  assert.deepEqual(normalizeArchiveFolderId(123), { valid: false, folderId: null });
});
