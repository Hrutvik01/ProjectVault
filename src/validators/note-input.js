const MAX_NOTE_CONTENT = 50000;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const MAX_NOTE_CONTENT_LENGTH = MAX_NOTE_CONTENT;

export function normalizeNoteFolderId(value) {
  if (value === undefined || value === null || value === '' || value === 'root') {
    return { valid: true, folderId: null };
  }
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    return { valid: false, folderId: null };
  }
  return { valid: true, folderId: value };
}

export function validateNoteInput({ title, description = '', content = '', contentFormat = 'MARKDOWN' } = {}) {
  const errors = {};
  const normalizedTitle = typeof title === 'string' ? title.trim() : '';
  const normalizedDescription = typeof description === 'string' ? description.trim() : '';
  const normalizedContent = typeof content === 'string' ? content : null;
  const normalizedFormat = typeof contentFormat === 'string' ? contentFormat.trim().toUpperCase() : '';

  if (!normalizedTitle) errors.title = 'Note title is required.';
  else if (normalizedTitle.length > 200) errors.title = 'Note title must be 200 characters or fewer.';

  if (typeof description !== 'string') errors.description = 'Note description must be text.';
  else if (normalizedDescription.length > 2000) errors.description = 'Note description must be 2,000 characters or fewer.';

  if (normalizedContent === null) errors.content = 'Note content must be text.';
  else if (normalizedContent.length > MAX_NOTE_CONTENT) errors.content = 'Notes must be 50,000 characters or fewer.';

  if (!['MARKDOWN', 'PLAIN_TEXT'].includes(normalizedFormat)) {
    errors.contentFormat = 'Choose Markdown or plain text for this note.';
  }

  if (Object.keys(errors).length) return { valid: false, errors };
  return {
    valid: true,
    errors: {},
    values: {
      title: normalizedTitle,
      description: normalizedDescription,
      content: normalizedContent,
      contentFormat: normalizedFormat
    }
  };
}
