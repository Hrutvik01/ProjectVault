import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');

test('project identity uses a consistent inline SVG icon system', () => {
  assert.match(dashboard, /const SVG_ICONS = Object\.freeze/);
  assert.match(dashboard, /function svgIcon\(name, extraClass = ''\)/);
  assert.match(dashboard, /function projectIconSvg\(project\)/);
  assert.match(dashboard, /project-identity-svg/);
});

test('Create and Edit Project expose a visual, accessible icon picker', () => {
  assert.match(dashboard, /PROJECT IDENTITY/);
  assert.match(dashboard, /class="project-icon-picker"/);
  assert.match(dashboard, /data-project-icon-choice=/);
  assert.match(dashboard, /aria-pressed="\$\{selected === key\}"/);
  assert.match(dashboard, /modalRoot\.querySelector\('#projectIcon'\)\.value = button\.dataset\.projectIconChoice/);
});

test('project card cover uses a prominent selected icon and clear Open Project wording', () => {
  assert.match(dashboard, /\$\{projectIconSvg\(project\)\}/);
  assert.match(dashboard, /<span class="document-cover-label">OPEN PROJECT<\/span>/);
  assert.match(dashboard, /View workspace/);
  assert.doesNotMatch(dashboard, /Click to open/);
});

test('Create Project and Options controls use SVG rather than Unicode glyphs', () => {
  assert.match(dashboard, /svgIcon\('plus', 'add-project-icon'\)/);
  assert.match(dashboard, /svgIcon\(["']moreVertical["'], ["']project-options-icon["']\)/);
  assert.match(html, /id="newProjectTop"[^>]*><svg class="pv-icon"/);
  assert.doesNotMatch(dashboard, /project-card-options[^>]*>⋯/);
  assert.doesNotMatch(dashboard, /class="add-plus">＋/);
});

test('resource and activity indicators use aligned SVG icons', () => {
  assert.match(dashboard, /project-count-icon/);
  assert.match(dashboard, /project-activity-icon/);
  for (const key of ['fileText', 'image', 'link', 'messageCircle', 'archive', 'stickyNote']) {
    assert.match(dashboard, new RegExp(`${key}: '<`));
  }
});

test('project status remains Active, On hold and Completed', () => {
  assert.match(dashboard, /\['ACTIVE', 'ON_HOLD', 'COMPLETED'\]/);
  assert.match(dashboard, /Active/);
  assert.match(dashboard, /On hold/);
  assert.match(dashboard, /Completed/);
  assert.doesNotMatch(dashboard, /Archived/);
});

test('icon picker remains compact, responsive, theme-aware and keyboard accessible', () => {
  assert.match(styles, /PROJECT CARD IDENTITY V3/);
  assert.match(styles, /\.project-icon-picker\s*\{/);
  assert.match(styles, /:focus-visible/);
  assert.match(styles, /data-theme="dark"/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});

