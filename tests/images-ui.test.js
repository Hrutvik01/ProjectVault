import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboard = readFileSync(new URL('../public/js/dashboard.js', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../public/css/documents.css', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/app.js', import.meta.url), 'utf8');

test('Images category is connected to its dedicated management workflow', () => {
  assert.match(dashboard, /categoryId === 'images'[\s\S]*?showImagesCategory\(project, type, view, home\)/);
  assert.match(app, /import imagesRoutes from '\.\/routes\/images\.routes\.js'/);
  assert.match(app, /app\.use\('\/api\/projects', imagesRoutes\)/);
});

test('image library lists private previews in the compact document-card layout', () => {
  assert.match(dashboard, /id="imageList"/);
  assert.match(dashboard, /document-library-card image-library-card/);
  assert.match(dashboard, /data-image-preview=/);
  assert.match(dashboard, /\/preview/);
  assert.match(styles, /\.image-card-cover/);
});

test('image upload supports raster formats only and enforces an 8 MB client limit', () => {
  assert.match(dashboard, /accept="\.png,\.jpg,\.jpeg,\.webp,\.gif/);
  assert.match(dashboard, /file\.size > 8 \* 1024 \* 1024/);
  assert.match(dashboard, /Only PNG, JPG, JPEG, WEBP and GIF images are supported/);
  assert.doesNotMatch(dashboard, /accept="[^"]*\.svg/);
});

test('image preview, download, edit and soft-delete actions are wired', () => {
  assert.match(dashboard, /function openImagePreview\(project, image\)/);
  assert.match(dashboard, /function openImageEdit\(project, image\)/);
  assert.match(dashboard, /function openImageDelete\(project, image\)/);
  assert.match(dashboard, /data-image-delete=/);
  assert.match(dashboard, /\/download/);
  assert.match(dashboard, /sendMutation\(`\$\{projectImagesUrl\(project\)\}\/\$\{encodeURIComponent\(image\.id\)\}`, 'DELETE'\)/);
});

test('image cards retain preview and action accessibility and responsive styling', () => {
  assert.match(dashboard, /aria-label="Preview \$\{escapeHtml\(image\.title\)\}"/);
  assert.match(dashboard, /alt="\$\{escapeHtml\(image\.title\)\}" loading="lazy"/);
  assert.match(styles, /@media \(max-width: 620px\)[\s\S]*?\.image-card-cover/);
  assert.match(styles, /prefers-reduced-motion: reduce/);
});
