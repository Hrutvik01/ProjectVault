import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const projectController = readFileSync(new URL('../src/controllers/projects.controller.js', import.meta.url), 'utf8');

test('Notes category is connected to its authenticated management workflow', () => {
  assert.match(dashboard, /categoryId === 'notes'[\s\S]*?showNotesCategory\(project, type, view, home\)/);
  assert.match(app, /import notesRoutes from '\.\/routes\/notes\.routes\.js'/);
  assert.match(app, /app\.use\('\/api\/projects', notesRoutes\)/);
});

test('Notes workspace loads notes and updates its category count', () => {
  assert.match(dashboard, /fetchProjectNotes\(project\)/);
  assert.match(dashboard, /\[data-category="notes"\] \.type-count/);
  assert.match(projectController, /notes: \{ \$sum: \{ \$cond: \[\{ \$eq: \['\$type', 'NOTE'\]\s*\}/);
});

test('Notes use the compact document card with preview, export and delete actions', () => {
  assert.match(dashboard, /id="noteList"/);
  assert.match(dashboard, /document-library-card note-library-card/);
  assert.match(dashboard, /data-note-preview=/);
  assert.match(dashboard, /data-note-delete=/);
  assert.match(dashboard, /function openNotePreview\(project, note\)/);
});

test('Note form supports Markdown, plain text, editing and nested folders', () => {
  assert.match(dashboard, /function openNoteForm\(project, note = null\)/);
  assert.match(dashboard, /name="contentFormat"/);
  assert.match(dashboard, /name="folderId"/);
  assert.match(dashboard, /sendMutation\(endpoint, editing \? 'PATCH' : 'POST', payload\)/);
});

test('Notes export and soft delete use authenticated resource endpoints', () => {
  assert.match(dashboard, /function openNoteDelete\(project, note\)/);
  assert.match(dashboard, /\/export/);
  assert.match(dashboard, /sendMutation\(`\$\{projectNotesUrl\(project\)\}\/\$\{encodeURIComponent\(note\.id\)\}`, 'DELETE'\)/);
  assert.match(dashboard, /function refreshNotesWorkspace\(project\)/);
});

test('Notes preserve dark-theme and responsive card and preview styling', () => {
  assert.match(styles, /\.note-card-cover/);
  assert.match(styles, /:root\[data-theme="dark"\] \.note-card-cover/);
  assert.match(styles, /\.note-preview-content/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.note-preview-content/);
});
