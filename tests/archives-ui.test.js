import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const projectController = readFileSync(new URL('../src/controllers/projects.controller.js', import.meta.url), 'utf8');

test('Archives category is connected to its dedicated management workflow', () => {
  assert.match(dashboard, /categoryId === 'archives'[\s\S]*?showArchivesCategory\(project, type, view, home\)/);
  assert.match(app, /import archivesRoutes from '\.\/routes\/archives\.routes\.js'/);
  assert.match(app, /app\.use\('\/api\/projects', archivesRoutes\)/);
});

test('archive upload is ZIP-only and enforces the 4 MB client limit', () => {
  assert.match(dashboard, /accept="\.zip,application\/zip/);
  assert.match(dashboard, /file\.size > 4 \* 1024 \* 1024/);
  assert.match(dashboard, /Only ZIP archives are supported/);
});

test('archive cards use the compact document-card design and open archive details', () => {
  assert.match(dashboard, /id="archiveList"/);
  assert.match(dashboard, /document-library-card archive-library-card/);
  assert.match(dashboard, /data-archive-preview=/);
  assert.match(dashboard, /function openArchivePreview\(project, archive\)/);
});

test('archive management supports upload progress, download, edit and soft delete', () => {
  assert.match(dashboard, /function uploadRawArchive\(/);
  assert.match(dashboard, /function openArchiveUpload\(project\)/);
  assert.match(dashboard, /\/download/);
  assert.match(dashboard, /function openArchiveEdit\(project, archive\)/);
  assert.match(dashboard, /function openArchiveDelete\(project, archive\)/);
  assert.match(dashboard, /data-archive-delete=/);
});

test('archive resources support nested folders and update workspace counts', () => {
  assert.match(dashboard, /name="folderId"/);
  assert.match(dashboard, /fetchProjectArchives\(project\)/);
  assert.match(dashboard, /\[data-category="archives"\] \.type-count/);
  assert.match(projectController, /archives: \{ \$sum: \{ \$cond: \[\{ \$eq: \['\$type', 'ARCHIVE'\]\s*\}/);
});

test('archive cards preserve dark-theme and responsive styling', () => {
  assert.match(styles, /\.archive-card-cover/);
  assert.match(styles, /:root\[data-theme="dark"\] \.archive-card-cover/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.archive-card-cover/);
});
