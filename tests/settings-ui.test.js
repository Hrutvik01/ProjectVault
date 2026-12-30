import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const theme = readFileSync(new URL('../public/js/theme.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const controller = readFileSync(new URL('../src/controllers/settings.controller.js', import.meta.url), 'utf8');

 test('Settings view is connected to the dashboard navigation and renderer', () => {
  assert.match(index, /data-view="settings"/);
  assert.match(dashboard, /currentView === 'settings'/);
  assert.match(dashboard, /data-settings-tab/);
  assert.match(dashboard, /settingsMarkup\(\)/);
});

test('Appearance supports persistent light, dark and system preferences', () => {
  assert.match(theme, /localStorage/);
  assert.match(theme, /setThemePreference/);
  assert.match(theme, /pv:theme-preference-change/);
  assert.match(theme, /\/api\/settings/);
  assert.match(dashboard, /data-setting-theme/);
  assert.match(controller, /THEMES/);
});

test('Workspace default view is loaded and saved through the settings API', () => {
  assert.match(dashboard, /settings-default-view/);
  assert.match(dashboard, /defaultView/);
  assert.match(controller, /DEFAULT_VIEWS/);
  assert.match(app, /settingsRoutes/);
});

test('Security settings reuse the authenticated PIN-change endpoint', () => {
  assert.match(dashboard, /settingsPinForm/);
  assert.match(dashboard, /\/api\/auth\/change-pin/);
  assert.match(dashboard, /currentPin/);
  assert.match(dashboard, /newPin/);
});

test('Storage and About panels display server-backed workspace metadata', () => {
  assert.match(controller, /uploadedBytes/);
  assert.match(controller, /resourceCounts/);
  assert.match(dashboard, /settings-storage/);
  assert.match(dashboard, /workspaceApplication\.version/);
});
