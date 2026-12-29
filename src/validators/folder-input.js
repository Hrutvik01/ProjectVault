const FOLDER_ID_PATTERN = /^[a-f\d]{24}$/i;
const ALLOWED_FIELDS = new Set(['name', 'parentFolderId']);
const FORBIDDEN_NAME_CHARACTERS = /[<>:"/\\|?*\u0000-\u001F]/;

/** Validate and normalize folder input. The client cannot set projectId,
 * ancestorIds, deletedAt, timestamps, or other server-managed fields.
 */
export function validateFolderPayload(input, { partial = false } = {}) {
  const errors = {};
  const values = {};

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, values, errors: { _form: 'Send folder details as a JSON object.' } };
  }

  const keys = Object.keys(input);
  if (keys.some((key) => !ALLOWED_FIELDS.has(key))) {
    errors._form = 'Only a folder name and parent folder can be changed here.';
  }

  if (!partial || Object.hasOwn(input, 'name')) {
    if (typeof input.name !== 'string') {
      errors.name = 'Enter a folder name.';
    } else {
      const name = input.name.trim();
      if (!name) errors.name = 'Folder name cannot be empty.';
      else if (name.length > 120) errors.name = 'Folder names can contain up to 120 characters.';
      else if (name === '.' || name === '..' || FORBIDDEN_NAME_CHARACTERS.test(name)) {
        errors.name = 'Folder names cannot contain reserved file-system characters.';
      } else values.name = name;
    }
  }

  if (Object.hasOwn(input, 'parentFolderId')) {
    if (input.parentFolderId !== null &&
        (typeof input.parentFolderId !== 'string' || !FOLDER_ID_PATTERN.test(input.parentFolderId))) {
      errors.parentFolderId = 'Choose a valid parent folder or the project root.';
    } else {
      values.parentFolderId = input.parentFolderId;
    }
  } else if (!partial) {
    values.parentFolderId = null;
  }

  if (partial && keys.length === 0) {
    errors._form = 'Choose a folder name or a new parent folder.';
  }

  return { valid: Object.keys(errors).length === 0, values, errors };
}

export const FOLDER_ID_REGEX = FOLDER_ID_PATTERN;
