const MAX_ARCHIVE_BYTES = 4 * 1024 * 1024;

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/g;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const LOCAL_FILE_HEADER = Buffer.from([0x50, 0x4b, 0x03, 0x04]);
const CENTRAL_DIRECTORY_HEADER = Buffer.from([0x50, 0x4b, 0x01, 0x02]);
const END_OF_CENTRAL_DIRECTORY = Buffer.from([0x50, 0x4b, 0x05, 0x06]);

export function normalizeArchiveFolderId(value) {
  if (value === undefined || value === null || value === '' || value === 'root') {
    return { valid: true, folderId: null };
  }
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    return { valid: false, folderId: null };
  }
  return { valid: true, folderId: value };
}

export function sanitizeArchiveFilename(value) {
  if (typeof value !== 'string') return '';
  const normalized = value.replace(/\\/g, '/').split('/').pop() || '';
  return normalized
    .replace(CONTROL_CHARACTERS, '')
    .replace(/[<>:"|?*]/g, '_')
    .trim()
    .replace(/^\.+$/, '')
    .slice(0, 255);
}

export function getArchiveType(filename) {
  const safeName = sanitizeArchiveFilename(filename);
  return /\.zip$/i.test(safeName) ? { mimeType: 'application/zip', label: 'ZIP' } : null;
}

/**
 * Validate the ZIP container without extracting it. This deliberately checks
 * both the local-file header and the end-of-central-directory record, so a
 * renamed text file or a partial upload is not accepted as an archive.
 */
export function hasZipStructure(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 22) return false;

  const searchStart = Math.max(0, buffer.length - 22 - 0xffff);
  const eocdOffset = buffer.lastIndexOf(END_OF_CENTRAL_DIRECTORY, buffer.length - 22);
  if (eocdOffset < searchStart || eocdOffset < 0 || eocdOffset + 22 > buffer.length) return false;

  const commentLength = buffer.readUInt16LE(eocdOffset + 20);
  if (eocdOffset + 22 + commentLength !== buffer.length) return false;

  const diskNumber = buffer.readUInt16LE(eocdOffset + 4);
  const centralDisk = buffer.readUInt16LE(eocdOffset + 6);
  const entriesOnDisk = buffer.readUInt16LE(eocdOffset + 8);
  const totalEntries = buffer.readUInt16LE(eocdOffset + 10);
  const centralSize = buffer.readUInt32LE(eocdOffset + 12);
  const centralOffset = buffer.readUInt32LE(eocdOffset + 16);

  if (diskNumber !== 0 || centralDisk !== 0 || entriesOnDisk !== totalEntries) return false;
  if (centralOffset + centralSize > eocdOffset) return false;

  // A standards-compliant empty ZIP contains only its EOCD record.
  if (totalEntries === 0) return centralSize === 0;

  if (centralSize < 46 || centralOffset + 46 > eocdOffset) return false;
  if (!buffer.subarray(centralOffset, centralOffset + 4).equals(CENTRAL_DIRECTORY_HEADER)) return false;

  const fileNameLength = buffer.readUInt16LE(centralOffset + 28);
  const extraLength = buffer.readUInt16LE(centralOffset + 30);
  const fileCommentLength = buffer.readUInt16LE(centralOffset + 32);
  const centralEntryEnd = centralOffset + 46 + fileNameLength + extraLength + fileCommentLength;
  if (centralEntryEnd > centralOffset + centralSize || centralEntryEnd > eocdOffset) return false;

  const localHeaderOffset = buffer.readUInt32LE(centralOffset + 42);
  if (localHeaderOffset + 30 > centralOffset) return false;
  if (!buffer.subarray(localHeaderOffset, localHeaderOffset + 4).equals(LOCAL_FILE_HEADER)) return false;

  return true;
}

export function validateArchiveUpload({ filename, title, description, buffer }) {
  const errors = {};
  const originalFileName = sanitizeArchiveFilename(filename);
  const type = getArchiveType(originalFileName);

  if (!originalFileName) errors.filename = 'Choose an archive with a valid filename.';
  else if (!type) errors.filename = 'Only ZIP archives are supported.';

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    errors.file = 'Choose a non-empty ZIP archive.';
  } else if (buffer.length > MAX_ARCHIVE_BYTES) {
    errors.file = 'ZIP archives must be 4 MB or smaller.';
  } else if (type && !hasZipStructure(buffer)) {
    errors.file = 'The selected file does not appear to be a complete, valid ZIP archive.';
  }

  const normalizedTitle = typeof title === 'string' ? title.trim() : '';
  const normalizedDescription = typeof description === 'string' ? description.trim() : '';
  if (!normalizedTitle) errors.title = 'Archive title is required.';
  else if (normalizedTitle.length > 200) errors.title = 'Archive title must be 200 characters or fewer.';
  if (normalizedDescription.length > 2000) errors.description = 'Description must be 2,000 characters or fewer.';

  if (Object.keys(errors).length) return { valid: false, errors };

  return {
    valid: true,
    errors: {},
    values: {
      originalFileName,
      title: normalizedTitle,
      description: normalizedDescription,
      mimeType: type.mimeType,
      fileSize: buffer.length
    }
  };
}

export const MAX_ARCHIVE_BYTES_LIMIT = MAX_ARCHIVE_BYTES;
