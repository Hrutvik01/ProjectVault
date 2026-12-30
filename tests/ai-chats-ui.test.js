import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('AI Chats category dispatches to the dedicated management workflow', () => {
  assert.match(dashboard, /categoryId === 'chats'[\s\S]*?showChatsCategory\(project, type, view, home\)/);
  assert.match(app, /import aiChatsRoutes from '\.\/routes\/ai-chats\.routes\.js'/);
  assert.match(app, /app\.use\('\/api\/projects', aiChatsRoutes\)/);
});

test('AI chat workspace loads and displays the saved conversation count', () => {
  assert.match(dashboard, /fetchProjectChats\(project\)/);
  assert.match(dashboard, /\[data-category="chats"\] \.type-count/);
});

test('AI chat cards use the compact document-card design and show platform identity', () => {
  assert.match(dashboard, /id="chatList"/);
  assert.match(dashboard, /document-library-card chat-library-card/);
  assert.match(dashboard, /chat\.platform/);
  assert.match(dashboard, /data-chat-preview=/);
  assert.match(styles, /\.chat-card-cover/);
});

test('AI chat form supports platform, URL, metadata and nested folders', () => {
  assert.match(dashboard, /function openChatForm\(project, chat = null\)/);
  assert.match(dashboard, /id="chatPlatform"/);
  assert.match(dashboard, /id="chatUrl"[\s\S]*?type="url"/);
  assert.match(dashboard, /name="folderId"/);
});

test('AI conversation details open external destinations safely in a new tab', () => {
  assert.match(dashboard, /function openChatPreview\(project, chat\)/);
  assert.match(dashboard, /target="_blank" rel="noopener noreferrer"/);
  assert.match(dashboard, /function safeConversationUrl\(value\)/);
});

test('AI chat editing and soft deletion are wired to authenticated mutation routes', () => {
  assert.match(dashboard, /function openChatDelete\(project, chat\)/);
  assert.match(dashboard, /sendMutation\(endpoint, editing \? 'PATCH' : 'POST', payload\)/);
  assert.match(dashboard, /sendMutation\(`\$\{projectChatsUrl\(project\)\}\/\$\{encodeURIComponent\(chat\.id\)\}`, 'DELETE'\)/);
});

test('AI chat cards and details preserve dark-theme and responsive styling', () => {
  assert.match(styles, /:root\[data-theme="dark"\] \.chat-card-cover/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.chat-preview-body/);
});
