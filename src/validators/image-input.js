const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export const IMAGE_TYPES = Object.freeze({
  '.png': Object.freeze({ mimeType: 'image/png', label: 'PNG' }),
  '.jpg': Object.freeze({ mimeType: 'image/jpeg', label: 'JPEG' }),
  '.jpeg': Object.freeze({ mimeType: 'image/jpeg', label: 'JPEG' }),
  '.webp': Object.freeze({ mimeType: 'image/webp', label: 'WEBP' }),
  '.gif': Object.freeze({ mimeType: 'image/gif', label: 'GIF' })
});

const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/g;

export function normalizeImageFolderId(value) {
  if (value === undefined || value === null || value === '' || value === 'root') {
    return { valid: true, folderId: null };
  }
  if (typeof value !== 'string' || !/^[a-f\d]{24}$/i.test(value)) {
    return { valid: false, folderId: null };
  }
  return { valid: true, folderId: value };
}

export function sanitizeImageFilename(value) {
  if (typeof value !== 'string') return '';
  const normalized = value.replace(/\\/g, '/').split('/').pop() || '';
  return normalized
    .replace(CONTROL_CHARACTERS, '')
    .replace(/[<>:"|?*]/g, '_')
    .trim()
    .replace(/^\.+$/, '')
    .slice(0, 255);
}

export function getImageType(filename) {
  const safeName = sanitizeImageFilename(filename);
  const dot = safeName.lastIndexOf('.');
  if (dot < 0) return null;
  return IMAGE_TYPES[safeName.slice(dot).toLowerCase()] || null;
}

function hasImageSignature(type, buffer) {
  if (type.label === 'JPEG') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (type.label === 'PNG') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (type.label === 'WEBP') {
    return buffer.length >= 12
      && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
      && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  if (type.label === 'GIF') {
    const signature = buffer.subarray(0, 6).toString('ascii');
    return signature === 'GIF87a' || signature === 'GIF89a';
  }
  return false;
}

export function validateImageUpload({ filename, title, description, buffer }) {
  const errors = {};
  const originalFileName = sanitizeImageFilename(filename);
  const type = getImageType(originalFileName);

  if (!originalFileName) errors.filename = 'Choose an image with a valid filename.';
  if (originalFileName && !type) errors.filename = 'Only PNG, JPG, JPEG, WEBP and GIF images are supported.';

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    errors.file = 'Choose a non-empty image.';
  } else if (buffer.length > MAX_IMAGE_BYTES) {
    errors.file = 'Images must be 8 MB or smaller.';
  } else if (type && !hasImageSignature(type, buffer)) {
    errors.file = `The selected file does not appear to be a valid ${type.label} image.`;
  }

  const normalizedTitle = typeof title === 'string' ? title.trim() : '';
  const normalizedDescription = typeof description === 'string' ? description.trim() : '';
  if (!normalizedTitle) errors.title = 'Image title is required.';
  else if (normalizedTitle.length > 200) errors.title = 'Image title must be 200 characters or fewer.';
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
      imageFormat: type.label,
      fileSize: buffer.length
    }
  };
}

export const MAX_IMAGE_BYTES_LIMIT = MAX_IMAGE_BYTES;
