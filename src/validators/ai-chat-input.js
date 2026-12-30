const CONTROL_CHARACTERS = /[\u0000-\u001F\u007F]/;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const AI_CHAT_PLATFORMS = Object.freeze(['CHATGPT', 'CLAUDE', 'GEMINI', 'OTHER']);

export function normalizeAiChatFolderId(value) {
  if (value === undefined || value === null || value === '' || value === 'root') {
    return { valid: true, folderId: null };
  }
  if (typeof value !== 'string' || !OBJECT_ID_PATTERN.test(value)) {
    return { valid: false, folderId: null };
  }
  return { valid: true, folderId: value };
}

export function normalizeConversationUrl(value) {
  if (typeof value !== 'string') return { valid: false, conversationUrl: '' };
  const raw = value.trim();
  if (!raw || raw.length > 2048 || CONTROL_CHARACTERS.test(raw)) {
    return { valid: false, conversationUrl: '' };
  }

  try {
    const parsed = new URL(raw);
    if (!['http:', 'https:'].includes(parsed.protocol)
      || !parsed.hostname
      || parsed.username
      || parsed.password) {
      return { valid: false, conversationUrl: '' };
    }
    return { valid: true, conversationUrl: parsed.toString() };
  } catch {
    return { valid: false, conversationUrl: '' };
  }
}

export function validateAiChatInput({ platform, conversationUrl, title, description } = {}) {
  const errors = {};
  const normalizedPlatform = typeof platform === 'string' ? platform.trim().toUpperCase() : '';
  const normalizedUrl = normalizeConversationUrl(conversationUrl);
  const normalizedTitle = typeof title === 'string' ? title.trim() : '';
  const normalizedDescription = typeof description === 'string' ? description.trim() : '';

  if (!AI_CHAT_PLATFORMS.includes(normalizedPlatform)) {
    errors.platform = 'Choose ChatGPT, Claude, Gemini or Other.';
  }
  if (!normalizedUrl.valid) {
    errors.conversationUrl = 'Enter a valid HTTP or HTTPS conversation URL without embedded credentials.';
  }
  if (!normalizedTitle) errors.title = 'Conversation title is required.';
  else if (normalizedTitle.length > 200) errors.title = 'Conversation title must be 200 characters or fewer.';
  if (normalizedDescription.length > 2000) errors.description = 'Description must be 2,000 characters or fewer.';

  if (Object.keys(errors).length) return { valid: false, errors };
  return {
    valid: true,
    errors: {},
    values: {
      platform: normalizedPlatform,
      conversationUrl: normalizedUrl.conversationUrl,
      title: normalizedTitle,
      description: normalizedDescription
    }
  };
}
