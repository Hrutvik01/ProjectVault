const MAX_DOCUMENT_BYTES = 4 * 1024 * 1024;

export const DOCUMENT_TYPES = Object.freeze({
  '.pdf': Object.freeze({ mimeType: 'application/pdf', label: 'PDF' }),
  '.docx': Object.freeze({
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    label: 'DOCX'
  }),
  '.txt': Object.freeze({ mimeType: 'text/plain; charset=utf-8', label: 'TXT' })
});

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/g;

/**
 * Convert the UI's project-root sentinel into MongoDB's null folder reference.
 * A non-root destination must be a 24-character MongoDB ObjectId string.
 */
export function normalizeDocumentFolderId(value) {
  if (value === undefined || value === null || value === '' || value === 'root') {
    return { valid: true, folderId: null };
  }

  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    return { valid: false, folderId: null };
  }

  return { valid: true, folderId: value };
}

export function sanitizeOriginalFilename(value) {
  if (typeof value !== 'string') return '';
  const normalized = value.replace(/\\/g, '/').split('/').pop() || '';
  return normalized
    .replace(CONTROL_CHARACTERS, '')
    .replace(/[<>:"|?*]/g, '_')
    .trim()
    .replace(/^\.+$/, '')
    .slice(0, 255);
}

export function getDocumentType(filename) {
  const safeName = sanitizeOriginalFilename(filename);
  const dot = safeName.lastIndexOf('.');
  if (dot < 0) return null;
  return DOCUMENT_TYPES[safeName.slice(dot).toLowerCase()] || null;
}

function validateFileSignature(type, buffer) {
  if (type.label === 'PDF') return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  if (type.label === 'DOCX') {
    return buffer.length >= 4
      && buffer[0] === 0x50
      && buffer[1] === 0x4b
      && buffer[2] === 0x03
      && buffer[3] === 0x04;
  }
  if (type.label === 'TXT') {
    if (buffer.includes(0)) return false;
    try {
      new TextDecoder('utf-8', { fatal: true }).decode(buffer);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export function validateDocumentUpload({ filename, title, description, buffer }) {
  const errors = {};
  const originalFileName = sanitizeOriginalFilename(filename);
  const type = getDocumentType(originalFileName);

  if (!originalFileName) errors.filename = 'Choose a document with a valid filename.';
  if (originalFileName && !type) errors.filename = 'Only PDF, DOCX and TXT documents are supported.';
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    errors.file = 'Choose a non-empty document.';
  } else {
    if (buffer.length > MAX_DOCUMENT_BYTES) {
      errors.file = 'Documents must be 4 MB or smaller.';
    } else if (type && !validateFileSignature(type, buffer)) {
      errors.file = `The selected file does not appear to be a valid ${type.label} document.`;
    }
  }

  const normalizedTitle = typeof title === 'string' ? title.trim() : '';
  const normalizedDescription = typeof description === 'string' ? description.trim() : '';
  if (!normalizedTitle) errors.title = 'Document title is required.';
  else if (normalizedTitle.length > 200) errors.title = 'Document title must be 200 characters or fewer.';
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

export const MAX_DOCUMENT_BYTES_LIMIT = MAX_DOCUMENT_BYTES;
