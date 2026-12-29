import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateProjectPayload } from '../src/validators/project-input.js';

const model = readFileSync(new URL('../src/models/project.model.js', import.meta.url), 'utf8');
const controller = readFileSync(new URL('../src/controllers/projects.controller.js', import.meta.url), 'utf8');
const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');

test('project model persists a constrained status and 0–100 progress value', () => {
  assert.match(model, /enum: \['ACTIVE', 'ON_HOLD', 'COMPLETED'\]/);
  assert.match(model, /progress:\s*\{[\s\S]*?min: 0,[\s\S]*?max: 100,[\s\S]*?default: 0/);
});

test('new projects receive Active status and zero progress defaults', () => {
  const result = validateProjectPayload({ name: 'Card upgrade test' });
  assert.equal(result.valid, true);
  assert.equal(result.values.status, 'ACTIVE');
  assert.equal(result.values.progress, 0);
});

test('project status and progress can be edited with validated values', () => {
  const result = validateProjectPayload({ status: 'ON_HOLD', progress: 65 }, { partial: true });
  assert.equal(result.valid, true);
  assert.deepEqual(result.values, { status: 'ON_HOLD', progress: 65 });
});

test('invalid status and out-of-range or fractional progress are rejected', () => {
  assert.equal(validateProjectPayload({ status: 'ARCHIVED' }, { partial: true }).valid, false);
  assert.equal(validateProjectPayload({ progress: -1 }, { partial: true }).valid, false);
  assert.equal(validateProjectPayload({ progress: 101 }, { partial: true }).valid, false);
  assert.equal(validateProjectPayload({ progress: 20.5 }, { partial: true }).valid, false);
});

test('project summaries aggregate all six resource types and the latest activity', () => {
  for (const key of ['documents', 'images', 'links', 'chats', 'archives', 'notes']) {
    assert.match(controller, new RegExp(`${key}: \\{ \\$sum:`));
    assert.match(dashboard, new RegExp(`\\['${key}'`));
  }
  assert.match(controller, /lastActivity:\s*\{ \$max: '\$updatedAt' \}/);
});

test('project cards display resource counts, status, favorite, activity and progress', () => {
  assert.match(dashboard, /project-card-cover-flags/);
  assert.match(dashboard, /project-card-favorite/);
  assert.match(dashboard, /Last activity/);
  assert.match(dashboard, /project-card-counts/);
  assert.match(dashboard, /project-card-progress-track/);
});

test('the project editor exposes icon, status and a manually editable progress range', () => {
  assert.match(dashboard, /name="icon"/);
  assert.match(dashboard, /name="status"/);
  assert.match(dashboard, /name="progress" type="range" min="0" max="100"/);
});

test('project card motion includes reduced-motion support and accessible progress values', () => {
  assert.match(styles, /@keyframes pv-project-menu-in/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
  assert.match(dashboard, /role="progressbar"/);
  assert.match(dashboard, /aria-valuenow="\$\{progress\}"/);
});
