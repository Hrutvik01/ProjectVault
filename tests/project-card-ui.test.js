import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');

test('project cards reuse the compact document library card structure', () => {
  assert.match(dashboard, /document-library-card project-library-card/);
  assert.match(dashboard, /document-card-cover project-card-cover/);
  assert.match(dashboard, /document-card-copy/);
  assert.match(dashboard, /document-card-actions project-card-actions/);
  assert.match(dashboard, /projectGrid\.classList\.add\('document-card-grid'\)/);
});

test('project card body remains a direct workspace-open control', () => {
  assert.match(dashboard, /document-card-preview project-card-preview/);
  assert.match(dashboard, /if \(project\) openProjectWorkspace\(project\)/);
});

test('project options are visible document-style actions, not hover-only controls', () => {
  assert.match(dashboard, /document-card-download project-card-options/);
  assert.match(dashboard, /data-project-menu=/);
  assert.match(styles, /\.project-library-card \.project-card-options/);
  assert.doesNotMatch(dashboard, /class="card-more"/);
});

test('project menu retains rename, favorite, folder and soft-delete actions', () => {
  assert.match(dashboard, /data-project-action="edit"/);
  assert.match(dashboard, /data-project-action="favorite"/);
  assert.match(dashboard, /data-project-action="folders"/);
  assert.match(dashboard, /data-project-action="delete"/);
  assert.match(dashboard, /sendMutation\(`\/api\/projects\/\$\{encodeURIComponent\(project\.id\)\}`, 'DELETE'\)/);
});

test('project option menu is anchored to the compact card action row', () => {
  assert.match(dashboard, /menuButton\.closest\('\.project-library-card'\)/);
  assert.match(dashboard, /card\.querySelector\('\.project-card-actions'\)/);
  assert.match(styles, /\.project-library-card \.project-menu/);
});