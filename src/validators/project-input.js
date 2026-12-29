export const PROJECT_ICON_KEYS = Object.freeze([
  'folder', 'code', 'brain', 'globe', 'briefcase', 'palette',
  'book', 'chart', 'camera', 'database', 'star', 'layers'
]);

export const PROJECT_COLOR_DEFAULT = '#91A7B4';

const ALLOWED_FIELDS = new Set(['name', 'description', 'icon', 'color', 'status', 'progress']);
const COLOR_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Validate and normalize user-controlled project fields before they reach Mongoose.
 * Unknown properties are rejected so clients cannot set projectNumber, deletedAt,
 * isFavorite, timestamps, or other server-owned fields.
 */
export function validateProjectPayload(input, { partial = false } = {}) {
  const errors = {};
  const values = {};

  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      valid: false,
      values,
      errors: { _form: 'Send project details as a JSON object.' }
    };
  }

  const keys = Object.keys(input);
  const unknownKeys = keys.filter((key) => !ALLOWED_FIELDS.has(key));
  if (unknownKeys.length > 0) {
    errors._form = 'Only name, description, icon, color, status and progress can be changed here.';
  }

  if (!partial || Object.hasOwn(input, 'name')) {
    if (typeof input.name !== 'string') {
      errors.name = 'Enter a project name.';
    } else {
      const name = input.name.trim();
      if (!name) errors.name = 'Project name cannot be empty.';
      else if (name.length > 120) errors.name = 'Project names can contain up to 120 characters.';
      else values.name = name;
    }
  }

  if (!partial || Object.hasOwn(input, 'description')) {
    if (input.description === undefined && !partial) {
      values.description = '';
    } else if (typeof input.description !== 'string') {
      errors.description = 'Description must be text.';
    } else if (input.description.length > 1000) {
      errors.description = 'Descriptions can contain up to 1,000 characters.';
    } else {
      values.description = input.description.trim();
    }
  }

  if (!partial || Object.hasOwn(input, 'icon')) {
    const icon = input.icon === undefined && !partial ? 'folder' : input.icon;
    if (typeof icon !== 'string' || !PROJECT_ICON_KEYS.includes(icon)) {
      errors.icon = 'Choose one of the available project icons.';
    } else {
      values.icon = icon;
    }
  }

  if (!partial || Object.hasOwn(input, 'color')) {
    const color = input.color === undefined && !partial ? PROJECT_COLOR_DEFAULT : input.color;
    if (typeof color !== 'string' || !COLOR_PATTERN.test(color)) {
      errors.color = 'Choose a valid project accent color.';
    } else {
      values.color = color.toUpperCase();
    }
  }

  if (!partial || Object.hasOwn(input, 'status')) {
    const status = input.status === undefined && !partial ? 'ACTIVE' : input.status;
    if (!['ACTIVE', 'ON_HOLD', 'COMPLETED'].includes(status)) {
      errors.status = 'Choose Active, On hold or Completed.';
    } else {
      values.status = status;
    }
  }

  if (!partial || Object.hasOwn(input, 'progress')) {
    const progress = input.progress === undefined && !partial ? 0 : input.progress;
    if (!Number.isInteger(progress) || progress < 0 || progress > 100) {
      errors.progress = 'Project progress must be a whole number from 0 to 100.';
    } else {
      values.progress = progress;
    }
  }

  if (partial && keys.length === 0) {
    errors._form = 'Choose at least one project detail to update.';
  }

  return { valid: Object.keys(errors).length === 0, values, errors };
}
