import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_CHAT_PLATFORMS,
  normalizeAiChatFolderId,
  normalizeConversationUrl,
  validateAiChatInput
} from '../src/validators/ai-chat-input.js';

const validInput = {
  platform: 'CHATGPT',
  conversationUrl: 'https://chatgpt.com/c/example',
  title: 'Architecture discussion',
  description: 'Model design notes'
};

test('AI chat platform allowlist contains ChatGPT, Claude, Gemini and Other', () => {
  assert.deepEqual(AI_CHAT_PLATFORMS, ['CHATGPT', 'CLAUDE', 'GEMINI', 'OTHER']);
});

test('AI chat validator accepts each supported platform', () => {
  for (const platform of AI_CHAT_PLATFORMS) {
    const result = validateAiChatInput({ ...validInput, platform });
    assert.equal(result.valid, true, platform);
    assert.equal(result.values.platform, platform);
  }
});

test('conversation URL normalization accepts HTTP and HTTPS and normalizes host casing', () => {
  assert.deepEqual(normalizeConversationUrl(' HTTPS://ChatGPT.COM/c/123 '), {
    valid: true,
    conversationUrl: 'https://chatgpt.com/c/123'
  });
  assert.equal(normalizeConversationUrl('http://claude.ai/chat/123').valid, true);
});

test('conversation URL rejects non-web protocols and relative values', () => {
  for (const value of ['javascript:alert(1)', 'data:text/html,hello', 'file:///etc/passwd', '/chat/123', '']) {
    assert.equal(normalizeConversationUrl(value).valid, false, value);
  }
});

test('conversation URL rejects embedded username or password credentials', () => {
  assert.equal(normalizeConversationUrl('https://user:secret@example.com/chat').valid, false);
  assert.equal(normalizeConversationUrl('https://user@example.com/chat').valid, false);
});

test('conversation URL rejects control characters and values over 2048 characters', () => {
  assert.equal(normalizeConversationUrl('https://example.com/\nchat').valid, false);
  assert.equal(normalizeConversationUrl(`https://example.com/${'a'.repeat(2050)}`).valid, false);
});

test('AI chat validator requires a supported platform and non-empty title', () => {
  const result = validateAiChatInput({ ...validInput, platform: 'UNKNOWN', title: ' ' });
  assert.ok(result.errors.platform);
  assert.ok(result.errors.title);
});

test('AI chat validator enforces title and description length limits', () => {
  const longTitle = validateAiChatInput({ ...validInput, title: 'x'.repeat(201) });
  const longDescription = validateAiChatInput({ ...validInput, description: 'x'.repeat(2001) });
  assert.ok(longTitle.errors.title);
  assert.ok(longDescription.errors.description);
});

test('AI chat folder normalization accepts the project root and valid ObjectIds', () => {
  const folderId = '507f1f77bcf86cd799439011';
  assert.deepEqual(normalizeAiChatFolderId('root'), { valid: true, folderId: null });
  assert.deepEqual(normalizeAiChatFolderId(undefined), { valid: true, folderId: null });
  assert.deepEqual(normalizeAiChatFolderId(folderId), { valid: true, folderId });
});

test('AI chat folder normalization rejects malformed folder identifiers', () => {
  assert.deepEqual(normalizeAiChatFolderId('not-a-folder'), { valid: false, folderId: null });
});
