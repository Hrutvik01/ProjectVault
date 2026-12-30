import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('Links category is connected to its authenticated API workflow', () => {
  assert.match(dashboard, /categoryId === 'links'[\s\S]*?showLinksCategory\(project, type, view, home\)/);
  assert.match(app, /import linksRoutes from '\.\/routes\/links\.routes\.js'/);
  assert.match(app, /app\.use\('\/api\/projects', linksRoutes\)/);
});

test('link library uses the compact document-card design and displays domain and folder', () => {
  assert.match(dashboard, /id="linkList"/);
  assert.match(dashboard, /document-library-card link-library-card/);
  assert.match(dashboard, /data-link-preview=/);
  assert.match(dashboard, /link\.domain/);
  assert.match(dashboard, /link\.folderPath/);
  assert.match(styles, /\.link-card-cover/);
});

test('link creation and editing support URL, metadata and nested folder selection', () => {
  assert.match(dashboard, /function openLinkForm\(project, link = null\)/);
  assert.match(dashboard, /id="linkUrl"[\s\S]*?type="url"/);
  assert.match(dashboard, /name="folderId"/);
  assert.match(dashboard, /const endpoint = editing[\s\S]*?projectLinksUrl\(project\);[\s\S]*?sendMutation\(endpoint, editing \? 'PATCH' : 'POST', payload\)/);
});

test('link details preview opens external destinations safely in a new tab', () => {
  assert.match(dashboard, /function openLinkPreview\(project, link\)/);
  assert.match(dashboard, /target="_blank" rel="noopener noreferrer"/);
  assert.match(dashboard, /function safeExternalUrl\(value\)/);
});

test('link open and soft-delete actions are wired', () => {
  assert.match(dashboard, /data-link-delete=/);
  assert.match(dashboard, /function openLinkDelete\(project, link\)/);
  assert.match(dashboard, /sendMutation\(`\$\{projectLinksUrl\(project\)\}\/\$\{encodeURIComponent\(link\.id\)\}`, 'DELETE'\)/);
});

test('link cards and preview modal retain dark-theme and responsive styling', () => {
  assert.match(styles, /:root\[data-theme="dark"\] \.link-card-cover/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.link-preview-body/);
});
