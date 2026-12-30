import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const index = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');
const discovery = readFileSync(new URL('../src/controllers/discovery.controller.js', import.meta.url), 'utf8');

 test('global search replaces project-only search and queries the discovery API', () => {
  assert.match(index, /Search everything/);
  assert.match(dashboard, /currentView = searchText \? 'search' : 'projects'/);
  assert.match(dashboard, /\/api\/search\?/);
  assert.match(discovery, /note\.content/);
  assert.match(discovery, /file\.originalFileName/);
  assert.match(discovery, /aiChat\.platform/);
});

test('search supports resource-type filters and stable sort options', () => {
  assert.match(dashboard, /data-discovery-type/);
  assert.match(dashboard, /data-discovery-sort/);
  assert.match(discovery, /\['recent', 'oldest', 'title'\]/);
  assert.match(discovery, /CATEGORY_TYPES/);
});

test('Favorites view includes both projects and resources', () => {
  assert.match(index, /data-view="favorites"/);
  assert.match(dashboard, /\/api\/favorites\?/);
  assert.match(dashboard, /discoveryProjectResults/);
  assert.match(dashboard, /discoveryResourceResults/);
});

test('resource cards expose favorite controls in all six project libraries', () => {
  for (const type of ['document', 'image', 'link', 'chat', 'archive', 'note']) {
    assert.match(dashboard, new RegExp(`resourceFavoriteButton\\(${type}\\)`));
  }
  assert.match(dashboard, /data-resource-favorite/);
});

test('resource favorites are persisted through an authenticated API route', () => {
  assert.match(app, /discoveryRoutes/);
  assert.match(discovery, /setResourceFavorite/);
  assert.match(discovery, /findOneAndUpdate/);
});

test('discovery resources use compact cards and retain theme and responsive layouts', () => {
  assert.match(dashboard, /document-library-card discovery-resource-card/);
  assert.match(styles, /\.discovery-page/);
  assert.match(styles, /\.resource-favorite-toggle/);
  assert.match(styles, /:root\[data-theme="dark"\] \.discovery-resource-cover/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.discovery-resource-grid/);
});
