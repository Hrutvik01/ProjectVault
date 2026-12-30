import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getImageType,
  normalizeImageFolderId,
  sanitizeImageFilename,
  validateImageUpload,
  MAX_IMAGE_BYTES_LIMIT
} from '../src/validators/image-input.js';

const validFields = { title: 'Wireframe', description: 'Approved visual reference' };
const signatures = {
  png: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
  jpeg: Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00]),
  webp: Buffer.from('RIFF\x10\x00\x00\x00WEBPVP8 ', 'binary'),
  gif: Buffer.from('GIF89a\x01\x00\x01\x00', 'binary')
};

test('image filename sanitizer removes path traversal and control characters', () => {
  assert.equal(sanitizeImageFilename('C:\\temp\\..\\screen.png'), 'screen.png');
  assert.equal(sanitizeImageFilename('../folder/wireframe\n.webp'), 'wireframe.webp');
});

test('image type allowlist accepts PNG, JPG, JPEG, WEBP and GIF only', () => {
  assert.equal(getImageType('screen.PNG').label, 'PNG');
  assert.equal(getImageType('photo.jpg').mimeType, 'image/jpeg');
  assert.equal(getImageType('photo.jpeg').mimeType, 'image/jpeg');
  assert.equal(getImageType('visual.webp').label, 'WEBP');
  assert.equal(getImageType('animation.gif').label, 'GIF');
  assert.equal(getImageType('vector.svg'), null);
  assert.equal(getImageType('document.pdf'), null);
});

test('image validator accepts supported raster file signatures', () => {
  for (const [filename, buffer, mimeType] of [
    ['screen.png', signatures.png, 'image/png'],
    ['photo.jpg', signatures.jpeg, 'image/jpeg'],
    ['visual.webp', signatures.webp, 'image/webp'],
    ['animation.gif', signatures.gif, 'image/gif']
  ]) {
    const result = validateImageUpload({ filename, ...validFields, buffer });
    assert.equal(result.valid, true, filename);
    assert.equal(result.values.mimeType, mimeType);
  }
});

test('image validator rejects an unsupported extension and SVG content', () => {
  const unsupported = validateImageUpload({ filename: 'vector.svg', ...validFields, buffer: Buffer.from('<svg/>') });
  assert.equal(unsupported.valid, false);
  assert.match(unsupported.errors.filename, /Only PNG, JPG, JPEG, WEBP and GIF/);
});

test('image validator rejects mismatched or fake signatures', () => {
  const result = validateImageUpload({ filename: 'fake.png', ...validFields, buffer: Buffer.from('not a PNG') });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /valid PNG image/);
});

test('image validator rejects an empty file', () => {
  const result = validateImageUpload({ filename: 'empty.png', ...validFields, buffer: Buffer.alloc(0) });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /non-empty/);
});

test('image validator enforces the 8 MB upload limit', () => {
  const result = validateImageUpload({
    filename: 'large.png', ...validFields,
    buffer: Buffer.alloc(MAX_IMAGE_BYTES_LIMIT + 1)
  });
  assert.equal(result.valid, false);
  assert.match(result.errors.file, /8 MB or smaller/);
});

test('image validator requires a title and enforces metadata limits', () => {
  const missingTitle = validateImageUpload({ filename: 'screen.png', title: '', description: '', buffer: signatures.png });
  const longTitle = validateImageUpload({ filename: 'screen.png', title: 'x'.repeat(201), description: '', buffer: signatures.png });
  const longDescription = validateImageUpload({ filename: 'screen.png', title: 'Okay', description: 'x'.repeat(2001), buffer: signatures.png });
  assert.ok(missingTitle.errors.title);
  assert.ok(longTitle.errors.title);
  assert.ok(longDescription.errors.description);
});

test('image upload destination normalizes the project root', () => {
  assert.deepEqual(normalizeImageFolderId('root'), { valid: true, folderId: null });
  assert.deepEqual(normalizeImageFolderId(undefined), { valid: true, folderId: null });
  assert.deepEqual(normalizeImageFolderId(''), { valid: true, folderId: null });
});

test('image upload destination accepts a valid folder and rejects malformed identifiers', () => {
  const folderId = '507f1f77bcf86cd799439011';
  assert.deepEqual(normalizeImageFolderId(folderId), { valid: true, folderId });
  assert.deepEqual(normalizeImageFolderId('not-a-folder'), { valid: false, folderId: null });
});
