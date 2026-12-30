const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export function normalizeLinkFolderId(value) {
  if (value === undefined || value === null || value === '' || value === 'root') {
    return { valid: true, folderId: null };
  }
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    return { valid: false, folderId: null };
  }
  return { valid: true, folderId: value };
}

export function normalizeHttpUrl(value) {
  if (typeof value !== 'string') return { valid: false, url: '', domain: '' };
  const raw = value.trim();
  if (!raw || raw.length > 2048 || CONTROL_CHARACTERS.test(raw)) {
    return { valid: false, url: '', domain: '' };
  }

  try {
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) {
      return { valid: false, url: '', domain: '' };
    }
    return {
      valid: true,
      url: parsed.toString(),
      domain: parsed.hostname.toLowerCase()
    };
  } catch {
    return { valid: false, url: '', domain: '' };
  }
}

export function validateLinkInput({ url, title, description } = {}) {
  const errors = {};
  const normalizedUrl = normalizeHttpUrl(url);
  const normalizedTitle = typeof title === 'string' ? title.trim() : '';
  const normalizedDescription = typeof description === 'string' ? description.trim() : '';

  if (!normalizedUrl.valid) {
    errors.url = 'Enter a valid HTTP or HTTPS website address (without saved credentials).';
  }
  if (!normalizedTitle) errors.title = 'Link title is required.';
  else if (normalizedTitle.length > 200) errors.title = 'Link title must be 200 characters or fewer.';
  if (normalizedDescription.length > 2000) errors.description = 'Description must be 2,000 characters or fewer.';

  if (Object.keys(errors).length) return { valid: false, errors };
  return {
    valid: true,
    errors: {},
    values: {
      url: normalizedUrl.url,
      domain: normalizedUrl.domain,
      title: normalizedTitle,
      description: normalizedDescription
    }
  };
}
