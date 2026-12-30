import { setThemePreference, getThemePreference } from './theme.js';

const projectGrid = document.querySelector('#projectGrid');
const projectCount = document.querySelector('#projectCount');
const sectionTitle = document.querySelector('#sectionTitle');
const recentList = document.querySelector('#recentList');
const dashboardError = document.querySelector('#dashboardError');
const searchInput = document.querySelector('#search');
const logoutButton = document.querySelector('#logout-button');
const toastElement = document.querySelector('#toast');
const modalRoot = document.querySelector('#modal-root');

const ICONS = Object.freeze({
  folder: 'Folder', code: 'Code', brain: 'AI / ML', globe: 'Web',
  briefcase: 'Business', palette: 'Design', book: 'Research', chart: 'Analytics',
  camera: 'Media', database: 'Data', star: 'Favorite', layers: 'Layers'
});
const SVG_ICONS = Object.freeze({
  folder: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><path d="M3.5 9h17"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  brain: '<path d="M9 4.5a3 3 0 0 0-5.5 1.6A3.5 3.5 0 0 0 4 13a3 3 0 0 0 5 4.5zM15 4.5a3 3 0 0 1 5.5 1.6A3.5 3.5 0 0 1 20 13a3 3 0 0 1-5 4.5zM12 4v16M8.8 9.5H12m3.2 4H12"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1.2a2 2 0 0 0 1.4-3.4 1.8 1.8 0 0 1 1.3-3.1H18a3 3 0 0 0 3-3c0-4.7-4-8.5-9-8.5Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  book: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22z"/><path d="M4 5.5v14A2.5 2.5 0 0 1 6.5 17H20M8 7h8"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-8M22 20H2"/>',
  camera: '<path d="M4 7h3l1.5-2h7L17 7h3a1 1 0 0 1 1 1v11H3V8a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
  database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  moreVertical: '<circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>',
  arrowRight: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5m7-7-7 7 7 7"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M5 20h14"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14M10 10v6m4-6v6"/>',
  x: '<path d="m18 6-12 12M6 6l12 12"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  fileText: '<path d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M14 3v5h5M8 12h7M8 16h7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="m4 17 5-4 3 2 3-3 5 5"/>',
  link: '<path d="M10 13.5 8.5 15a4 4 0 0 1-5.7-5.7l3-3a4 4 0 0 1 5.7 0M14 10.5 15.5 9a4 4 0 0 1 5.7 5.7l-3 3a4 4 0 0 1-5.7 0M8.5 12h7"/>',
  messageCircle: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.7 8.7 0 0 1-3.5-.7L4 20l1.4-3.5A7.2 7.2 0 0 1 4 12c0-4.1 3.6-7.5 8-7.5s8 3.1 8 7Z"/>',
  archive: '<path d="M4 4h16v4H4zM5 8v12h14V8M9 12h6"/>',
  stickyNote: '<path d="M5 3h14v13l-5 5H5z"/><path d="M14 21v-5h5M8 8h8M8 12h6"/>'
});
function svgIcon(name, extraClass = '') {
  const markup = SVG_ICONS[name] || SVG_ICONS.folder;
  const safeClass = /^[a-z0-9 _-]*$/i.test(extraClass) ? extraClass : '';
  return `<svg class="pv-icon ${safeClass}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${markup}</svg>`;
}
const PROJECT_COLORS = Object.freeze([
  ['amber', '#E8A72A', '#FFF1CE'], ['coral', '#E96D50', '#FFE5DD'],
  ['brown', '#927969', '#EEE6E0'], ['green', '#35A66B', '#DFF4E7'],
  ['teal', '#25A6AD', '#DEF3F3'], ['blue', '#3479C8', '#E2EEFB'],
  ['slate', '#697F9B', '#E7EDF4'], ['purple', '#8D5BB0', '#F0E7F6'],
  ['pink', '#D64F91', '#FAE4EF']
]);
const TYPES = Object.freeze([
  { id: 'documents', name: 'Documents', desc: 'PDF, DOCX, TXT', icon: 'fileText', tone: '#D45E64', soft: '#FAE8E9' },
  { id: 'images', name: 'Images', desc: 'UI, wireframes & visuals', icon: 'image', tone: '#4C82C7', soft: '#E7F0FC' },
  { id: 'links', name: 'Links', desc: 'Websites, GitHub & docs', icon: 'link', tone: '#348F87', soft: '#E2F3F0' },
  { id: 'chats', name: 'AI Chats', desc: 'ChatGPT, Claude & more', icon: 'messageCircle', tone: '#8A68B5', soft: '#F0EAFA' },
  { id: 'archives', name: 'Archives', desc: 'ZIP & project assets', icon: 'archive', tone: '#B17D3E', soft: '#F7EDDE' },
  { id: 'notes', name: 'Notes', desc: 'Ideas, decisions & context', icon: 'stickyNote', tone: '#C58B36', soft: '#FBF1DF' }
]);

let projects = [];
let currentView = 'projects';
let searchText = '';
let discoveryType = 'all';
let discoverySort = 'recent';
let discoveryRequestSequence = 0;
let toastTimer = null;
let previousFocus = null;

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function safeColor(value, index = 0) {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value || ''))
    ? String(value)
    : PROJECT_COLORS[index % PROJECT_COLORS.length][1];
}

function iconFor(project) {
  const storedIcon = Object.hasOwn(ICONS, project?.icon) ? project.icon : null;
  if (storedIcon && storedIcon !== 'folder') return storedIcon;
  const name = String(project?.name || '').toLowerCase();
  if (name.includes('linkvault')) return 'globe';
  if (name.includes('memora')) return 'book';
  if (name.includes('ruvia') || name.includes('ai lab')) return 'brain';
  return storedIcon || 'folder';
}

function projectIconSvg(project) {
  return svgIcon(iconFor(project), 'project-identity-svg');
}

function showToast(message) {
  if (!toastElement) return;
  toastElement.textContent = message;
  toastElement.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastElement.classList.remove('show'), 2500);
}

function mountModal(markup, focusSelector = '[data-modal-close]') {
  closeModal();
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  modalRoot.innerHTML = markup;
  modalRoot.querySelector(focusSelector)?.focus();
  document.body.classList.add('pv-modal-open');
}

function closeModal() {
  if (!modalRoot) return;
  modalRoot.innerHTML = '';
  document.body.classList.remove('pv-modal-open');
  if (previousFocus instanceof HTMLElement) previousFocus.focus();
  previousFocus = null;
}

async function readJson(response) {
  const body = await response.json().catch(() => null);
  if (response.status === 401) {
    window.location.replace('/login');
    throw new Error('Your workspace session has expired.');
  }
  if (!response.ok || body?.success !== true) {
    throw new Error(body?.error?.message || 'The request could not be completed. Please try again.');
  }
  return body.data ?? {};
}

async function getCsrfToken() {
  const response = await fetch('/api/auth/csrf', {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  const body = await readJson(response);
  if (!body.csrfToken) throw new Error('Could not start a secure request. Refresh and try again.');
  return body.csrfToken;
}

async function sendMutation(url, method, payload) {
  const csrfToken = await getCsrfToken();
  const response = await fetch(url, {
    method, credentials: 'same-origin', cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json'
    },
    body: payload === undefined ? undefined : JSON.stringify(payload)
  });
  return readJson(response);
}

async function loadProjects() {
  if (!projectGrid) return;
  dashboardError.hidden = true;
  projectGrid.setAttribute('aria-busy', 'true');
  projectGrid.innerHTML = '<div class="project-skeleton"></div><div class="project-skeleton"></div><div class="project-skeleton"></div>';
  try {
    const response = await fetch('/api/projects', {
      credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
    });
    const data = await readJson(response);
    projects = Array.isArray(data.projects) ? data.projects : [];
    render();
  } catch (error) {
    projectGrid.innerHTML = '';
    projectGrid.setAttribute('aria-busy', 'false');
    projectCount.textContent = 'Collection unavailable';
    dashboardError.hidden = false;
    showToast(error.message || 'Projects could not be loaded.');
  }
}

function formatLastActivity(value) {
  const date = value ? new Date(value) : null;
  if (!date || !Number.isFinite(date.getTime())) return 'No activity yet';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const absoluteSeconds = Math.abs(seconds);
  const unit = absoluteSeconds < 60 ? 'second'
    : absoluteSeconds < 3600 ? 'minute'
      : absoluteSeconds < 86400 ? 'hour'
        : absoluteSeconds < 2592000 ? 'day' : 'month';
  const divisor = { second: 1, minute: 60, hour: 3600, day: 86400, month: 2592000 }[unit];
  return new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' }).format(Math.round(seconds / divisor), unit);
}

function projectCard(project, index) {
  const number = Number.isInteger(project.projectNumber) && project.projectNumber > 0 ? project.projectNumber : index + 1;
  const accent = safeColor(project.color, index);
  const id = escapeHtml(project.id);
  const name = escapeHtml(project.name);
  const description = escapeHtml(project.description || 'Your dedicated space for project files, references and conversations.');
  const resourceCount = Number.isFinite(project.resourceCount) ? project.resourceCount : 0;
  const folderCount = Number.isFinite(project.folderCount) ? project.folderCount : 0;
  const folderLabel = `${folderCount} ${folderCount === 1 ? 'folder' : 'folders'}`;
  const resourceLabel = `${resourceCount} ${resourceCount === 1 ? 'saved resource' : 'saved resources'}`;
  const counts = project.resourceCounts || {};
  const resourceTypes = [
    ['documents', 'fileText', 'Documents'], ['images', 'image', 'Images'], ['links', 'link', 'Links'],
    ['chats', 'messageCircle', 'AI Chats'], ['archives', 'archive', 'Archives'], ['notes', 'stickyNote', 'Notes']
  ];
  const progress = Math.max(0, Math.min(100, Number.isFinite(Number(project.progress)) ? Number(project.progress) : 0));
  const status = ['ACTIVE', 'ON_HOLD', 'COMPLETED'].includes(project.status) ? project.status : 'ACTIVE';
  const statusLabels = { ACTIVE: 'Active', ON_HOLD: 'On hold', COMPLETED: 'Completed' };
  const lastActivity = escapeHtml(formatLastActivity(project.lastActivity || project.updatedAt || project.createdAt));
  const countMarkup = resourceTypes.map(([key, symbol, label]) => {
    const count = Number.isFinite(Number(counts[key])) ? Number(counts[key]) : 0;
    return `<span class="project-count-item" title="${label}: ${count}" aria-label="${label}: ${count}">${svgIcon(symbol, "project-count-icon")}<b>${count}</b></span>`;
  }).join('');
  return `
    <article class="document-library-card project-library-card" data-project-id="${id}" style="--project-accent:${accent}">
      <button class="document-card-preview project-card-preview" type="button" aria-label="Open project ${name}">
        <span class="document-card-cover project-card-cover">
          <span class="document-cover-sheet project-cover-sheet"><span class="project-cover-symbol">${projectIconSvg(project)}</span><i></i><i></i></span>
          <span class="document-cover-side"><span class="document-cover-label">OPEN PROJECT</span><span class="document-cover-hint">View workspace ${svgIcon("arrowRight", "project-open-arrow")}</span></span>
          <span class="project-card-cover-flags"><span class="project-card-status status-${status.toLowerCase()}">${statusLabels[status]}</span><span class="project-card-favorite ${project.isFavorite ? "is-favorite" : ""}" title="${project.isFavorite ? 'Favorite project' : 'Not a favorite'}" aria-label="${project.isFavorite ? 'Favorite project' : 'Not a favorite'}">${svgIcon("star", "project-favorite-icon")}</span></span>
          <span class="document-cover-size">PROJECT ${String(number).padStart(2, '0')}</span>
        </span>
        <span class="document-card-copy">
          <span class="document-card-title">${name}</span>
          <span class="document-card-description">${description}</span>
          <span class="document-card-filename"><span class="document-filename-label">FOLDERS</span>${folderLabel}</span>
          <span class="document-card-location"><span class="project-activity-line">${svgIcon("clock", "project-activity-icon")} ${resourceLabel} Ãƒâ€šÃ‚Â· Last activity ${lastActivity}</span></span>
          <span class="project-card-counts" aria-label="Resource counts">${countMarkup}</span>
          <span class="project-card-progress-meta"><span>PROGRESS</span><b>${progress}%</b></span>
          <span class="project-card-progress-track" role="progressbar" aria-label="${name} progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}"><span style="width:${progress}%"></span></span>
        </span>
      </button>
      <div class="document-card-actions project-card-actions">
        <button class="document-card-download project-card-options" data-project-menu="${id}" type="button" aria-label="${name} options" title="Project options">${svgIcon("moreVertical", "project-options-icon")} <span>Options</span></button>
      </div>
    </article>`;
}

function addCard() {
  return `<button class="add-card" id="addProject" type="button"><span class="add-plus">${svgIcon('plus', 'add-project-icon')}</span><strong>Create a project</strong><small>Start with a new project folder</small></button>`;
}

async function renderRecentPanel() {
  if (!recentList) return;
  try {
    const response = await fetch('/api/documents/recent', {
      credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
    });
    const data = await readJson(response);
    const rows = Array.isArray(data.documents) ? data.documents : [];
    recentList.innerHTML = rows.length ? rows.map((document) => `
      <button class="resource-row recent-document-row" type="button" data-recent-document="${escapeHtml(document.projectId)}">
        <span class="resource-icon">Ã¢â€“Â¤</span>
        <span class="quick-copy"><span class="resource-name">${escapeHtml(document.title)}</span><span class="resource-sub">${escapeHtml(document.projectName)} Ã‚Â· ${escapeHtml(document.fileName)}</span></span>
        <span class="resource-tag">DOC</span>
      </button>`).join('') : '<div class="empty">Your recently added documents will appear here.</div>';
    recentList.querySelectorAll('[data-recent-document]').forEach((button) => {
      button.addEventListener('click', async () => {
        const project = projects.find((item) => item.id === button.dataset.recentDocument);
        if (project) { await openProjectWorkspace(project); await showProjectCategory(project, 'documents'); }
      });
    });
  } catch {
    recentList.innerHTML = '<div class="empty">Recently added documents are temporarily unavailable.</div>';
  }
}

let workspaceSettings = { theme: getThemePreference(), defaultView: 'projects' };
let workspaceStorage = null;
let workspaceSecurity = null;
let workspaceApplication = { name: 'Project Vault', version: '0.2.0' };
let activeSettingsTab = 'appearance';

window.addEventListener('pv:theme-preference-change', (event) => {
  const theme = event.detail?.theme;
  if (['light', 'dark', 'system'].includes(theme)) workspaceSettings.theme = theme;
});

function formatSettingsBytes(value) {
  const bytes = Math.max(0, Number(value) || 0);
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${units[unit]}`;
}

function formatSettingsDate(value) {
  if (!value) return 'Not recorded';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Not recorded';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  }).format(date);
}

function settingsMetric(label, value, detail = '') {
  return `<article class="settings-metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong>${detail ? `<small>${escapeHtml(detail)}</small>` : ''}</article>`;
}

function settingsMarkup() {
  const storage = workspaceStorage;
  const counts = storage?.resourceCounts || {};
  const themeOptions = [
    ['light', 'Light', 'A bright, clean workspace'],
    ['dark', 'Dark', 'A low-light workspace'],
    ['system', 'System', 'Follow your device preference']
  ];
  const tabs = [
    ['appearance', 'Appearance', 'Display and theme'],
    ['workspace', 'Workspace', 'Default landing view'],
    ['security', 'Security', 'PIN and access'],
    ['storage', 'Storage & Data', 'Saved workspace information'],
    ['about', 'About', 'Application details']
  ];
  const themeCards = themeOptions.map(([value, label, description]) => {
    const selected = workspaceSettings.theme === value;
    return `<button class="settings-theme-option ${selected ? 'selected' : ''}" type="button" data-setting-theme="${value}" aria-pressed="${selected}">
      <span class="settings-theme-preview settings-theme-preview-${value}" aria-hidden="true"><i></i><i></i><i></i></span>
      <span class="settings-theme-copy"><strong>${label}</strong><small>${description}</small></span>
      <span class="settings-theme-check" aria-hidden="true">${selected ? '&#10003;' : ''}</span>
    </button>`;
  }).join('');
  const tabButtons = tabs.map(([id, label, description]) => `
    <button class="settings-tab ${activeSettingsTab === id ? 'active' : ''}" type="button" data-settings-tab="${id}" aria-pressed="${activeSettingsTab === id}">
      <strong>${label}</strong><small>${description}</small>
    </button>`).join('');
  const totalFiles = storage ? storage.uploadedFileCount : null;
  const totalBytes = storage ? formatSettingsBytes(storage.uploadedBytes) : 'Loading…';
  const resourceTotal = storage ? storage.resourceCount : 'Loading…';

  return `<div class="settings-shell">
    <div class="settings-intro"><div><span class="settings-eyebrow">WORKSPACE CONTROL CENTRE</span><h2>Settings</h2><p>Shape how your private Project Vault works.</p></div><span class="settings-private-pill"><span></span> Private workspace</span></div>
    <div class="settings-layout">
      <aside class="settings-sidebar" aria-label="Settings sections">${tabButtons}</aside>
      <div class="settings-content">
        <section class="settings-pane" data-settings-pane="appearance" ${activeSettingsTab !== 'appearance' ? 'hidden' : ''}>
          <div class="settings-pane-heading"><span class="settings-pane-icon">&#9681;</span><div><h3>Appearance</h3><p>Choose the look that feels right for your workspace.</p></div></div>
          <div class="settings-card"><div class="settings-card-heading"><strong>Theme preference</strong><span>Saved to your workspace</span></div><div class="settings-theme-grid">${themeCards}</div></div>
          <p class="settings-footnote">System mode follows your device appearance and updates when your operating system changes.</p>
        </section>
        <section class="settings-pane" data-settings-pane="workspace" ${activeSettingsTab !== 'workspace' ? 'hidden' : ''}>
          <div class="settings-pane-heading"><span class="settings-pane-icon">&#9638;</span><div><h3>Workspace preferences</h3><p>Set how Project Vault opens when you unlock it.</p></div></div>
          <div class="settings-card settings-preference-row"><div><strong>Default landing view</strong><p>Choose the first workspace view shown after login.</p></div>
            <select class="settings-select" id="settings-default-view" aria-label="Default landing view">
              <option value="projects" ${workspaceSettings.defaultView === 'projects' ? 'selected' : ''}>Projects</option>
              <option value="recent" ${workspaceSettings.defaultView === 'recent' ? 'selected' : ''}>Recent</option>
              <option value="favorites" ${workspaceSettings.defaultView === 'favorites' ? 'selected' : ''}>Favorites</option>
            </select>
          </div>
          <p class="settings-footnote">Your choice is stored with your workspace settings and applies on the next unlock.</p>
        </section>
        <section class="settings-pane" data-settings-pane="security" ${activeSettingsTab !== 'security' ? 'hidden' : ''}>
          <div class="settings-pane-heading"><span class="settings-pane-icon">&#128274;</span><div><h3>Security</h3><p>Protect access to your private workspace.</p></div></div>
          <div class="settings-card"><div class="settings-card-heading"><strong>Change workspace PIN</strong><span>6–12 digits</span></div>
            <form id="settingsPinForm" class="settings-pin-form" novalidate>
              <label class="settings-field"><span>Current PIN</span><input name="currentPin" type="password" inputmode="numeric" autocomplete="current-password" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></label>
              <label class="settings-field"><span>New PIN</span><input name="newPin" type="password" inputmode="numeric" autocomplete="new-password" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></label>
              <label class="settings-field"><span>Confirm new PIN</span><input name="confirmPin" type="password" inputmode="numeric" autocomplete="new-password" minlength="6" maxlength="12" pattern="[0-9]{6,12}" required></label>
              <p class="settings-inline-note">Changing your PIN signs out all active sessions. You will be asked to unlock again with your new PIN.</p>
              <div class="settings-form-footer"><span class="settings-form-status" id="settingsPinStatus" role="status" aria-live="polite"></span><button class="btn dark" type="submit">Update PIN</button></div>
            </form>
          </div>
          <div class="settings-card settings-security-meta"><div><span>Last successful login</span><strong>${escapeHtml(formatSettingsDate(workspaceSecurity?.lastLoginAt))}</strong></div><div><span>PIN last changed</span><strong>${escapeHtml(formatSettingsDate(workspaceSecurity?.pinChangedAt))}</strong></div><div><span>Session control</span><strong>Use “Lock workspace” to sign out on this device.</strong></div></div>
        </section>
        <section class="settings-pane" data-settings-pane="storage" ${activeSettingsTab !== 'storage' ? 'hidden' : ''}>
          <div class="settings-pane-heading"><span class="settings-pane-icon">&#9635;</span><div><h3>Storage &amp; Data</h3><p>An overview of the information saved in this workspace.</p></div></div>
          <div class="settings-metrics-grid">
            ${settingsMetric('Projects', storage ? storage.projectCount : '…')}
            ${settingsMetric('Folders', storage ? storage.folderCount : '…')}
            ${settingsMetric('Resources', resourceTotal)}
            ${settingsMetric('Uploaded files', totalFiles === null ? '…' : totalFiles)}
          </div>
          <div class="settings-card settings-storage-card"><div class="settings-card-heading"><strong>Saved resource breakdown</strong><span>Active items</span></div>
            <div class="settings-breakdown-row"><span>Documents</span><strong>${counts.documents ?? '…'}</strong></div>
            <div class="settings-breakdown-row"><span>Images</span><strong>${counts.images ?? '…'}</strong></div>
            <div class="settings-breakdown-row"><span>Links</span><strong>${counts.links ?? '…'}</strong></div>
            <div class="settings-breakdown-row"><span>AI Chats</span><strong>${counts.aiChats ?? '…'}</strong></div>
            <div class="settings-breakdown-row"><span>Archives</span><strong>${counts.archives ?? '…'}</strong></div>
            <div class="settings-breakdown-row"><span>Notes</span><strong>${counts.notes ?? '…'}</strong></div>
            <div class="settings-storage-total"><span>Size of tracked uploaded files</span><strong>${totalBytes}</strong></div>
          </div>
          <p class="settings-footnote">File size reflects ready uploads recorded in workspace metadata. It is not a Vercel Blob account quota or billing estimate.</p>
        </section>
        <section class="settings-pane" data-settings-pane="about" ${activeSettingsTab !== 'about' ? 'hidden' : ''}>
          <div class="settings-pane-heading"><span class="settings-pane-icon">V.</span><div><h3>About Project Vault</h3><p>Your private home for projects, files, references and ideas.</p></div></div>
          <div class="settings-about-card"><div class="settings-about-mark">V.</div><div><h4>${escapeHtml(workspaceApplication.name || 'Project Vault')}</h4><p>Private project and knowledge workspace</p><span>Version ${escapeHtml(workspaceApplication.version || '0.2.0')}</span></div></div>
          <div class="settings-card settings-about-details"><div><span>Workspace model</span><strong>Private, single-owner</strong></div><div><span>Structured metadata</span><strong>MongoDB</strong></div><div><span>Uploaded file storage</span><strong>Private Blob storage</strong></div><div><span>Access protection</span><strong>PIN authentication and secure sessions</strong></div></div>
          <p class="settings-footnote">Project Vault keeps resource metadata separate from uploaded file contents. Keep your workspace PIN private.</p>
        </section>
      </div>
    </div>
  </div>`;
}

async function refreshSettingsData() {
  try {
    const response = await fetch('/api/settings', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    const data = await readJson(response);
    workspaceSettings = { ...workspaceSettings, ...(data.settings || {}) };
    workspaceStorage = data.storage || null;
    workspaceSecurity = data.security || null;
    workspaceApplication = data.application || workspaceApplication;
    if (currentView === 'settings') render();
  } catch (error) {
    if (currentView === 'settings') showToast(error.message || 'Settings could not be refreshed.');
  }
}

async function initializeDashboard() {
  try {
    const response = await fetch('/api/settings', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    const data = await readJson(response);
    workspaceSettings = { ...workspaceSettings, ...(data.settings || {}) };
    workspaceStorage = data.storage || null;
    workspaceSecurity = data.security || null;
    workspaceApplication = data.application || workspaceApplication;
    if (['projects', 'recent', 'favorites'].includes(workspaceSettings.defaultView)) {
      currentView = workspaceSettings.defaultView;
    }
  } catch {
    // Keep the safe local defaults when settings cannot be loaded.
  }
  await loadProjects();
}

async function handleSettingsClick(event) {
  const tabButton = event.target.closest('[data-settings-tab]');
  if (tabButton) {
    activeSettingsTab = tabButton.dataset.settingsTab;
    projectGrid.querySelectorAll('[data-settings-tab]').forEach((button) => {
      const active = button === tabButton;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    projectGrid.querySelectorAll('[data-settings-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.settingsPane !== activeSettingsTab;
    });
    return;
  }

  const themeButton = event.target.closest('[data-setting-theme]');
  if (!themeButton) return;
  const theme = themeButton.dataset.settingTheme;
  if (!['light', 'dark', 'system'].includes(theme)) return;
  projectGrid.querySelectorAll('[data-setting-theme]').forEach((button) => { button.disabled = true; });
  const result = await setThemePreference(theme);
  workspaceSettings.theme = theme;
  projectGrid.querySelectorAll('[data-setting-theme]').forEach((button) => { button.disabled = false; });
  if (result.synced) showToast('Theme preference saved.');
  else showToast('Theme changed on this device, but cloud sync failed. Try again.');
}

async function handleSettingsChange(event) {
  if (event.target.id !== 'settings-default-view') return;
  const select = event.target;
  const previous = workspaceSettings.defaultView || 'projects';
  select.disabled = true;
  try {
    const result = await sendMutation('/api/settings', 'PATCH', { defaultView: select.value });
    workspaceSettings = { ...workspaceSettings, ...(result.settings || {}) };
    showToast('Default landing view saved.');
  } catch (error) {
    select.value = previous;
    showToast(error.message || 'Workspace preference could not be saved.');
  } finally {
    select.disabled = false;
  }
}

async function handleSettingsSubmit(event) {
  const form = event.target;
  if (!(form instanceof HTMLFormElement) || form.id !== 'settingsPinForm') return;
  event.preventDefault();
  const currentPin = form.elements.currentPin.value;
  const newPin = form.elements.newPin.value;
  const confirmPin = form.elements.confirmPin.value;
  const status = form.querySelector('#settingsPinStatus');
  const submit = form.querySelector('button[type="submit"]');

  if (!/^\d{6,12}$/.test(currentPin) || !/^\d{6,12}$/.test(newPin)) {
    if (status) status.textContent = 'PINs must contain 6 to 12 digits.';
    return;
  }
  if (newPin !== confirmPin) {
    if (status) status.textContent = 'The new PIN entries do not match.';
    form.elements.confirmPin.focus();
    return;
  }
  if (newPin === currentPin) {
    if (status) status.textContent = 'Choose a different new PIN.';
    return;
  }

  if (submit) { submit.disabled = true; submit.textContent = 'Updating…'; }
  if (status) status.textContent = 'Verifying your current PIN…';
  try {
    const result = await sendMutation('/api/auth/change-pin', 'POST', { currentPin, newPin });
    if (status) status.textContent = 'PIN updated. Redirecting to unlock…';
    showToast(result.message || 'PIN changed. Unlock again with your new PIN.');
    window.location.replace(result.redirectTo || '/login');
  } catch (error) {
    if (status) status.textContent = error.message || 'PIN could not be changed.';
    if (submit) { submit.disabled = false; submit.textContent = 'Update PIN'; }
  }
}

function render() {
  const settingsView = currentView === 'settings';
  const dashboardHero = document.querySelector('.hero');
  const dashboardPanels = document.querySelector('.below');
  if (dashboardHero) dashboardHero.hidden = settingsView;
  if (dashboardPanels) dashboardPanels.hidden = settingsView;
  projectGrid.classList.add('document-card-grid');
  if (settingsView) {
    sectionTitle.textContent = 'Settings';
    projectCount.textContent = 'Workspace preferences';
    projectGrid.innerHTML = settingsMarkup();
    projectGrid.setAttribute('aria-busy', 'false');
    document.querySelectorAll('[data-view]').forEach((button) => {
      button.classList.toggle('active', button.dataset.view === currentView);
    });
    return;
  }
  if (currentView === 'search' || currentView === 'favorites') {
    const mode = currentView;
    sectionTitle.textContent = mode === 'favorites' ? 'Favorites' : 'Search results';
    projectGrid.innerHTML = discoveryShellMarkup(mode);
    projectCount.textContent = mode === 'favorites' ? 'Loading favorites...' : 'Enter at least 2 characters';
    attachDiscoveryFilters(mode);
    if (mode === 'favorites' || searchText.length >= 2) loadDiscoveryItems(mode);
    else {
      discoveryRequestSequence += 1;
      const status = projectGrid.querySelector('#discoveryStatus');
      if (status) status.textContent = 'Type at least 2 characters to search projects and all saved resource types.';
    }
  } else {
    const normalizedSearch = searchText.toLowerCase();
    const visible = projects.filter((project) =>
      `${project.name || ''} ${project.description || ''}`.toLowerCase().includes(normalizedSearch)
    );
    if (currentView === 'projects') {
      sectionTitle.textContent = 'Your projects';
      projectGrid.innerHTML = visible.map(projectCard).join('') + (visible.length === 0
        ? '<div class="empty-projects"><strong>Your project space is ready.</strong>Create a project to give your folders, documents, links, notes and other resources a home.</div>' : '') + addCard();
      projectCount.textContent = `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`;
    } else {
      sectionTitle.textContent = 'Recently added';
      projectGrid.innerHTML = '<div class="empty-projects"><strong>Loading recent documents...</strong>Your latest saved documents will appear here.</div>';
      projectCount.textContent = 'Recent documents';
      loadRecentDocumentCards();
    }
  }
  projectGrid.setAttribute('aria-busy', 'false');
  document.querySelectorAll('[data-view]').forEach((button) => {
    button.classList.toggle('active', button.dataset.view === currentView);
  });
  renderRecentPanel();
}
function projectMenuMarkup(project) {
  const id = escapeHtml(project.id);
  return `<div class="project-menu" data-menu-for="${id}" role="menu">
    <button type="button" data-project-action="edit" data-project-id="${id}" role="menuitem">Edit project</button>
    <button type="button" data-project-action="favorite" data-project-id="${id}" role="menuitem">${project.isFavorite ? 'Remove from favorites' : 'Add to favorites'}</button>
    <button type="button" data-project-action="folders" data-project-id="${id}" role="menuitem">Manage folders</button>
    <button type="button" class="danger" data-project-action="delete" data-project-id="${id}" role="menuitem">Delete project</button>
  </div>`;
}

function closeProjectMenus() {
  projectGrid.querySelectorAll('.project-menu').forEach((menu) => menu.remove());
}

async function handleGridClick(event) {
  const create = event.target.closest('#addProject');
  if (create) { openProjectForm('create'); return; }

  const discoveryButton = event.target.closest('[data-discovery-open]');
  if (discoveryButton) { await openDiscoveryResource(discoveryButton); return; }

  const menuButton = event.target.closest('[data-project-menu]');
  if (menuButton) {
    event.stopPropagation();
    const card = menuButton.closest('.project-library-card');
    const existing = card.querySelector('.project-menu');
    closeProjectMenus();
    if (!existing) {
      const project = projects.find((item) => item.id === menuButton.dataset.projectMenu);
      if (project) card.querySelector('.project-card-actions').insertAdjacentHTML('beforeend', projectMenuMarkup(project));
    }
    return;
  }

  const action = event.target.closest('[data-project-action]');
  if (action) {
    event.stopPropagation();
    const project = projects.find((item) => item.id === action.dataset.projectId);
    if (!project) return;
    closeProjectMenus();
    if (action.dataset.projectAction === 'edit') openProjectForm('edit', project);
    else if (action.dataset.projectAction === 'delete') openDeleteConfirmation(project);
    else if (action.dataset.projectAction === 'folders') openFolderManager(project, null);
    else if (action.dataset.projectAction === 'favorite') await toggleProjectFavorite(project);
    return;
  }

  const card = event.target.closest('[data-project-id]');
  if (card) {
    const project = projects.find((item) => item.id === card.dataset.projectId);
    if (project) openProjectWorkspace(project);
  }
}

async function handleGridKeydown(event) {
  if ((event.key === 'Enter' || event.key === ' ') && event.target.matches('.project-card')) {
    event.preventDefault();
    const project = projects.find((item) => item.id === event.target.dataset.projectId);
    if (project) openProjectWorkspace(project);
  }
}

function colorChoices(selected) {
  return PROJECT_COLORS.map(([name, value]) => `
    <label class="color-choice ${selected.toUpperCase() === value ? 'selected' : ''}" style="background:${value}" title="${name}">
      <input type="radio" name="color" value="${value}" ${selected.toUpperCase() === value ? 'checked' : ''} aria-label="${name}" hidden>
    </label>`).join('');
}

function iconChoices(selected) {
  return Object.entries(ICONS).map(([key, label]) => `
    <button class="project-icon-choice ${selected === key ? 'is-selected' : ''}" type="button" data-project-icon-choice="${key}" aria-label="${label} icon" aria-pressed="${selected === key}" title="${label}">
      ${svgIcon(key, 'project-icon-choice-svg')}<span>${label}</span>
    </button>`).join('');
}

function openProjectForm(mode, project = null) {
  const editing = mode === 'edit';
  const selectedColor = safeColor(project?.color || PROJECT_COLORS[5][1]).toUpperCase();
  const selectedIcon = ICONS[project?.icon] ? project.icon : 'folder';
  const selectedStatus = ['ACTIVE', 'ON_HOLD', 'COMPLETED'].includes(project?.status) ? project.status : 'ACTIVE';
  const selectedProgress = Number.isInteger(project?.progress) ? Math.max(0, Math.min(100, project.progress)) : 0;
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="projectFormTitle">
        <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">PROJECT VAULTÃƒÂ£Ã¢â€šÂ¬Ã¢â€šÂ¬/ÃƒÂ£Ã¢â€šÂ¬Ã¢â€šÂ¬${editing ? 'EDIT PROJECT' : 'NEW PROJECT'}</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div>
          <div class="modal-project-name" id="projectFormTitle" style="margin-top:18px">${editing ? 'Edit project' : 'Create a project'}</div>
          <div class="modal-project-desc">${editing ? 'Update your project details and project status.' : 'Give this project its own space.'}</div>
        </header>
        <div class="modal-body"><form id="projectForm" class="form-grid">
          <div class="field"><label for="projectName">PROJECT NAME</label><input id="projectName" name="name" maxlength="120" required autocomplete="off" placeholder="e.g. My next idea" value="${escapeHtml(project?.name || '')}"></div>
          <div class="field"><label for="projectDescription">DESCRIPTION</label><textarea id="projectDescription" name="description" maxlength="1000" placeholder="What is this project about?">${escapeHtml(project?.description || '')}</textarea></div>
          <div class="field"><label>PROJECT IDENTITY</label><input id="projectIcon" name="icon" type="hidden" value="${selectedIcon}"><div class="project-icon-picker" role="group" aria-label="Choose a project icon" style="--project-accent:${selectedColor}">${iconChoices(selectedIcon)}</div></div>
          <div class="field"><label>PROJECT COLOR</label><div class="color-options">${colorChoices(selectedColor)}</div></div>
          <div class="field"><label for="projectStatus">PROJECT STATUS</label><select id="projectStatus" name="status"><option value="ACTIVE" ${selectedStatus === 'ACTIVE' ? 'selected' : ''}>Active</option><option value="ON_HOLD" ${selectedStatus === 'ON_HOLD' ? 'selected' : ''}>On hold</option><option value="COMPLETED" ${selectedStatus === 'COMPLETED' ? 'selected' : ''}>Completed</option></select></div>
          <div class="field project-progress-field"><label for="projectProgress">PROJECT PROGRESS <output id="projectProgressValue">${selectedProgress}%</output></label><input id="projectProgress" name="progress" type="range" min="0" max="100" step="1" value="${selectedProgress}"></div>
          <div class="form-error" id="projectFormError" role="alert" hidden></div>
          <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">${editing ? 'Save changes' : 'Create project'}</button></div>
        </form></div>
      </section>
    </div>`, '#projectName');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelectorAll('input[name="color"]').forEach((input) => input.addEventListener('change', () => {
    modalRoot.querySelectorAll('.color-choice').forEach((label) => label.classList.toggle('selected', label.querySelector('input') === input));
  }));
  modalRoot.querySelectorAll('[data-project-icon-choice]').forEach((button) => button.addEventListener('click', () => {
    modalRoot.querySelector('#projectIcon').value = button.dataset.projectIconChoice;
    modalRoot.querySelectorAll('[data-project-icon-choice]').forEach((choice) => {
      const selected = choice === button;
      choice.classList.toggle('is-selected', selected);
      choice.setAttribute('aria-pressed', String(selected));
    });
  }));  modalRoot.querySelector('#projectProgress').addEventListener('input', (event) => {
    modalRoot.querySelector('#projectProgressValue').textContent = `${event.currentTarget.value}%`;
  });
  modalRoot.querySelector('#projectForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const errorRegion = modalRoot.querySelector('#projectFormError');
    const payload = {
      name: form.elements.name.value,
      description: form.elements.description.value,
      icon: form.elements.icon.value,
      color: form.querySelector('input[name="color"]:checked')?.value || selectedColor,
      status: form.elements.status.value,
      progress: Number(form.elements.progress.value)
    };
    submit.disabled = true;
    submit.textContent = editing ? 'SavingÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦' : 'CreatingÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦';
    errorRegion.hidden = true;
    try {
      await sendMutation(editing ? `/api/projects/${encodeURIComponent(project.id)}` : '/api/projects', editing ? 'PATCH' : 'POST', payload);
      closeModal();
      showToast(editing ? 'Project updated.' : 'Project created.');
      await loadProjects();
    } catch (error) {
      errorRegion.textContent = error.message || 'Project details could not be saved.';
      errorRegion.hidden = false;
      submit.disabled = false;
      submit.textContent = editing ? 'Save changes' : 'Create project';
    }
  });
}

function openDeleteConfirmation(project) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="deleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE PROJECT</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div>
        <div class="modal-project-name" id="deleteTitle" style="margin-top:18px">Move this project out?</div>
        <div class="modal-project-desc"><strong>${escapeHtml(project.name)}</strong> will disappear from your active dashboard.</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. Project records and their resources are not permanently erased by this action.</p>
        <div class="form-error" id="deleteProjectError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmDeleteProject" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmDeleteProject');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmDeleteProject').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const errorRegion = modalRoot.querySelector('#deleteProjectError');
    button.disabled = true;
    button.textContent = 'RemovingÃ¢â‚¬Â¦';
    try {
      await sendMutation(`/api/projects/${encodeURIComponent(project.id)}`, 'DELETE');
      closeModal(); showToast('Project moved out of the active workspace.'); await loadProjects();
    } catch (error) {
      errorRegion.textContent = error.message || 'Project could not be removed.';
      errorRegion.hidden = false; button.disabled = false; button.textContent = 'Move to deleted';
    }
  });
}

async function toggleProjectFavorite(project) {
  try {
    await sendMutation(`/api/projects/${encodeURIComponent(project.id)}/favorite`, 'PATCH', { isFavorite: !project.isFavorite });
    showToast(project.isFavorite ? 'Removed from favorites.' : 'Added to favorites.');
    await loadProjects();
  } catch (error) { showToast(error.message || 'Favorite status could not be updated.'); }
}

function projectFolderUrl(project) { return `/api/projects/${encodeURIComponent(project.id)}/folders`; }
async function fetchFolders(project, parentFolderId = null, view = '') {
  const query = view === 'tree' ? '?view=tree' : `?parentFolderId=${encodeURIComponent(parentFolderId || 'root')}`;
  const response = await fetch(`${projectFolderUrl(project)}${query}`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

function projectFolderChips(project, folders) {
  if (!folders.length) return '<span class="subfolder-empty">No subfolders yet.</span>';
  return folders.map((folder) => `<button class="subfolder-chip" type="button" data-open-folder="${escapeHtml(folder.id)}"><span>Ã¢â€“Â°</span><b>${escapeHtml(folder.name)}</b><span class="muted">${folder.childCount} subfolders</span></button>`).join('');
}

async function openProjectWorkspace(project) {
  const icon = iconFor(project);
  const accent = safeColor(project.color);
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal" role="dialog" aria-modal="true" aria-labelledby="workspaceTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">WORKSPACE / PROJECTS / ${escapeHtml(project.name.toUpperCase())}</div><button class="close-btn" type="button" data-modal-close aria-label="Close project">${svgIcon('x', 'close-icon')}</button></div>
        <div class="modal-project-line"><div class="modal-project-icon" style="background:linear-gradient(145deg,${accent},${accent}bb)">${projectIconSvg(project)}</div><div><div class="modal-project-name" id="workspaceTitle">${escapeHtml(project.name)}</div><div class="modal-project-desc">${escapeHtml(project.description || 'Your dedicated project workspace.')}</div></div></div>
        <div class="modal-toolbar"><button class="btn dark small" type="button" data-add-resource>${svgIcon('plus', 'toolbar-action-icon')} Add resource</button><button class="btn light small" type="button" data-new-folder>${svgIcon('plus', 'toolbar-action-icon')} New folder</button><button class="btn light small" type="button" data-edit-project>Edit project</button></div>
      </header>
      <div class="modal-body"><section id="categoryHome"><div class="modal-section-head"><div><div class="modal-section-title">Project resources</div><div class="modal-section-sub">Choose a resource type to browse everything saved in this project.</div></div><div class="section-meta">${project.resourceCount || 0} items</div></div>
        <div class="resource-type-grid">${TYPES.map((type) => `<button class="resource-type-card" type="button" data-category="${type.id}" style="--tone:${type.tone};--soft:${type.soft}"><span class="type-symbol">${svgIcon(type.icon, 'resource-type-icon')}</span><span><span class="type-name">${type.name}</span><span class="type-desc" style="display:block">${type.desc}</span></span><span class="type-count">${Number(project.resourceCount || 0) === 0 ? '0' : '...'}</span></button>`).join('')}</div>
        <div class="subfolder-section"><div class="modal-section-head"><div><div class="modal-section-title">Folders</div><div class="modal-section-sub">Create your own subfolders to organize the project further.</div></div><button class="btn light small" type="button" data-new-folder>${svgIcon('plus', 'toolbar-action-icon')} New folder</button></div><div class="subfolder-list" id="projectFolderChips"><span class="muted">Loading foldersÃ¢â‚¬Â¦</span></div></div>
      </section><section class="category-view" id="categoryView"></section></div>
    </section></div>`, '[data-modal-close]');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelectorAll('[data-new-folder]').forEach((button) => button.addEventListener('click', () => openFolderManager(project, null)));
  modalRoot.querySelector('[data-edit-project]').addEventListener('click', () => openProjectForm('edit', project));
  modalRoot.querySelector('[data-add-resource]').addEventListener('click', () => openDocumentUpload(project));
  modalRoot.querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => showProjectCategory(project, button.dataset.category)));
  try {
    const [folderData, documentData, imageData, linkData, chatData, archiveData, noteData] = await Promise.all([

      fetchFolders(project, null),
      fetchProjectDocuments(project).catch(() => ({ documents: [] })),
      fetchProjectImages(project).catch(() => ({ images: [] })),
      fetchProjectLinks(project).catch(() => ({ links: [] })),
      fetchProjectChats(project).catch(() => ({ chats: [] })),
      fetchProjectArchives(project).catch(() => ({ archives: [] })),
      fetchProjectNotes(project).catch(() => ({ notes: [] }))
      // PHASE 12: AI CHAT COUNT DATA
    ]);
    const chipContainer = modalRoot.querySelector('#projectFolderChips');
    if (chipContainer) chipContainer.innerHTML = projectFolderChips(project, folderData.folders || []);
    chipContainer?.querySelectorAll('[data-open-folder]').forEach((button) => button.addEventListener('click', () => openFolderManager(project, button.dataset.openFolder)));
    const documentCount = modalRoot.querySelector('[data-category="documents"] .type-count');
    if (documentCount) documentCount.textContent = String((documentData.documents || []).length);
    const imageCount = modalRoot.querySelector('[data-category="images"] .type-count');
    if (imageCount) imageCount.textContent = String((imageData.images || []).length);
    const linkCount = modalRoot.querySelector('[data-category="links"] .type-count');
    if (linkCount) linkCount.textContent = String((linkData.links || []).length);
    const chatCount = modalRoot.querySelector('[data-category="chats"] .type-count');
    if (chatCount) chatCount.textContent = String((chatData.chats || []).length);

    const archiveCount = modalRoot.querySelector('[data-category="archives"] .type-count');
    if (archiveCount) archiveCount.textContent = String((archiveData.archives || []).length);
    const noteCount = modalRoot.querySelector('[data-category="notes"] .type-count');
    if (noteCount) noteCount.textContent = String((noteData.notes || []).length);
    // PHASE 14: NOTES COUNT DISPLAY
    // PHASE 12: AI CHAT COUNT DISPLAY
  } catch (error) {
    const chipContainer = modalRoot.querySelector('#projectFolderChips');
    if (chipContainer) chipContainer.innerHTML = `<span class="subfolder-empty">${escapeHtml(error.message || 'Folders could not be loaded.')}</span>`;
  }
}

async function showProjectCategory(project, categoryId) {
  const type = TYPES.find((item) => item.id === categoryId);
  if (!type) return;
  const home = modalRoot.querySelector('#categoryHome');
  const view = modalRoot.querySelector('#categoryView');
  if (!home || !view) return;
  home.style.display = 'none';
  view.classList.add('active');

  if (categoryId === 'documents') {
    await showDocumentsCategory(project, type, view, home);
    return;
  }
  if (categoryId === 'images') {
    await showImagesCategory(project, type, view, home);
    return;
  }  // PHASE 11: links category dispatch
  // PHASE 12: AI CHAT CATEGORY DISPATCH
  if (categoryId === 'chats') {
    await showChatsCategory(project, type, view, home);
    return;
  }
  if (categoryId === 'links') {
    await showLinksCategory(project, type, view, home);
    return;
  }

  // PHASE 13: ARCHIVES CATEGORY DISPATCH
  // PHASE 14: NOTES CATEGORY DISPATCH
  if (categoryId === 'notes') {
    await showNotesCategory(project, type, view, home);
    return;
  }

  if (categoryId === 'archives') {
    await showArchivesCategory(project, type, view, home);
    return;
  }


  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">Ã¢â€ Â ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="--tone:${type.tone};--soft:${type.soft};background:${type.soft};color:${type.tone}">${svgIcon(type.icon, 'resource-type-icon')}</span><div><h3>${type.name}</h3><p>${type.desc}</p></div></div><div><button class="btn dark small" type="button" data-add-resource>Ã¯Â¼â€¹ Add ${type.name === 'AI Chats' ? 'chat' : type.name.slice(0, -1).toLowerCase()}</button></div></div>
    <div class="item-list"><div class="item-empty"><strong>No ${type.name.toLowerCase()} yet</strong>${type.name} storage will be connected in its dedicated phase.</div></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => { view.classList.remove('active'); home.style.display = ''; view.innerHTML = ''; });
  view.querySelector('[data-add-resource]').addEventListener('click', () => showToast('This resource type is coming in its dedicated phase.'));
}

function projectDocumentsUrl(project) {
  return `/api/projects/${encodeURIComponent(project.id)}/documents`;
}

async function fetchProjectDocuments(project) {
  const response = await fetch(`${projectDocumentsUrl(project)}?folderId=all`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

function formatDocumentSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return 'Ã¢â‚¬â€';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

async function showDocumentsCategory(project, type, view, home) {
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">Ã¢â€ Â ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="background:${type.soft};color:${type.tone}">${svgIcon(type.icon, 'resource-type-icon')}</span><div><h3>Documents</h3><p>PDF, DOCX and TXT documents saved in this project.</p></div></div><div><button class="btn dark small" type="button" data-upload-document>Ã¯Â¼â€¹ Upload document</button></div></div>
    <div class="document-list-status">Loading your documentsÃ¢â‚¬Â¦</div><div class="item-list document-list" id="documentList"></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => { view.classList.remove('active'); home.style.display = ''; view.innerHTML = ''; });
  view.querySelector('[data-upload-document]').addEventListener('click', () => openDocumentUpload(project));

  try {
    const data = await fetchProjectDocuments(project);
    const documents = Array.isArray(data.documents) ? data.documents : [];
    const status = view.querySelector('.document-list-status');
    const list = view.querySelector('#documentList');
    if (!status || !list) return;
    status.textContent = `${data.totalDocuments ?? documents.length} saved document${(data.totalDocuments ?? documents.length) === 1 ? '' : 's'}`;
    list.classList.add('document-card-grid');
    list.innerHTML = documents.length ? documents.map((document) => {
      const baseUrl = `${projectDocumentsUrl(project)}/${encodeURIComponent(document.id)}`;
      const extension = String(document.fileName || '').split('.').pop().toUpperCase();
      const kind = ['PDF', 'DOCX', 'TXT'].includes(extension) ? extension : 'FILE';
      const folderLabel = document.folderPath ? document.folderPath : 'Project root';
      const description = document.description || 'No description added yet.';
      return `<article class="document-library-card">
        <button class="document-card-preview" type="button" data-document-preview="${escapeHtml(document.id)}" aria-label="Preview ${escapeHtml(document.title)}">
          <span class="document-card-cover document-cover-${kind.toLowerCase()}">
            <span class="document-cover-sheet"><span>${kind}</span><i></i><i></i><i></i></span>
            <span class="document-cover-side"><span class="document-cover-label">PROJECT DOCUMENT</span><span class="document-cover-hint">Click to preview Ã¢â€ â€”</span></span>
            <span class="document-cover-size">${formatDocumentSize(document.fileSize)}</span>
          </span>
          <span class="document-card-copy">
            <span class="document-card-title">${escapeHtml(document.title)}</span>
            <span class="document-card-description">${escapeHtml(description)}</span>
            <span class="document-card-filename"><span class="document-filename-label">FILE</span>${escapeHtml(document.fileName)}</span>
            <span class="document-card-location">Ã¢â€“Â± ${escapeHtml(folderLabel)}</span>
          </span>
        </button>
        <div class="document-card-actions">
          ${resourceFavoriteButton(document)}<a class="document-card-download" href="${baseUrl}/download" download>Ã¢â€ â€œ Download</a>
          <button class="document-card-delete" type="button" data-document-delete="${escapeHtml(document.id)}">Ãƒâ€” <span>Delete</span></button>
        </div>
      </article>`;
    }).join('') : '<div class="item-empty document-empty-state"><strong>No documents yet</strong>Upload a PDF, DOCX or TXT file to start this projectÃ¢â‚¬â„¢s document library.</div>';

    list.querySelectorAll('[data-document-preview]').forEach((button) => button.addEventListener('click', () => {
      const document = documents.find((item) => item.id === button.dataset.documentPreview);
      if (document) openDocumentPreview(project, document);
    }));
    list.querySelectorAll('[data-document-delete]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      const document = documents.find((item) => item.id === button.dataset.documentDelete);
      if (document) openDocumentDelete(project, document);
    }));
  } catch (error) {
    const list = view.querySelector('#documentList');
    const status = view.querySelector('.document-list-status');
    if (status) status.textContent = 'Documents unavailable';
    if (list) list.innerHTML = `<div class="item-empty"><strong>Documents could not be loaded.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

function projectImagesUrl(project) {
  return `/api/projects/${encodeURIComponent(project.id)}/images`;
}

async function fetchProjectImages(project) {
  const response = await fetch(`${projectImagesUrl(project)}?folderId=all`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

async function showImagesCategory(project, type, view, home) {
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">Ã¢â€ Â ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="background:${type.soft};color:${type.tone}">${svgIcon('image', 'image-category-icon')}</span><div><h3>Images</h3><p>PNG, JPG, WEBP and GIF images saved in this project.</p></div></div><div><button class="btn dark small" type="button" data-upload-image>Ã¯Â¼â€¹ Upload image</button></div></div>
    <div class="document-list-status">Loading your imagesÃ¢â‚¬Â¦</div><div class="item-list document-list" id="imageList"></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => { view.classList.remove('active'); home.style.display = ''; view.innerHTML = ''; });
  view.querySelector('[data-upload-image]').addEventListener('click', () => openImageUpload(project));

  try {
    const data = await fetchProjectImages(project);
    const images = Array.isArray(data.images) ? data.images : [];
    const status = view.querySelector('.document-list-status');
    const list = view.querySelector('#imageList');
    if (!status || !list) return;
    const total = data.totalImages ?? images.length;
    status.textContent = `${total} saved image${total === 1 ? '' : 's'}`;
    list.classList.add('document-card-grid');
    list.innerHTML = images.length ? images.map((image) => {
      const baseUrl = `${projectImagesUrl(project)}/${encodeURIComponent(image.id)}`;
      const previewUrl = `${baseUrl}/preview`;
      const folderLabel = image.folderPath || 'Project root';
      const description = image.description || 'No description added yet.';
      const format = String(image.fileName || '').split('.').pop().toUpperCase();
      return `<article class="document-library-card image-library-card">
        <button class="document-card-preview" type="button" data-image-preview="${escapeHtml(image.id)}" aria-label="Preview ${escapeHtml(image.title)}">
          <span class="document-card-cover image-card-cover">
            <img src="${previewUrl}" alt="${escapeHtml(image.title)}" loading="lazy" decoding="async">
            <span class="image-cover-scrim"></span>
            <span class="document-cover-side"><span class="document-cover-label">PROJECT IMAGE</span><span class="document-cover-hint">Click to preview ${svgIcon('arrowRight', 'image-preview-arrow')}</span></span>
            <span class="document-cover-size">${formatDocumentSize(image.fileSize)}</span>
          </span>
          <span class="document-card-copy">
            <span class="document-card-title">${escapeHtml(image.title)}</span>
            <span class="document-card-description">${escapeHtml(description)}</span>
            <span class="document-card-filename"><span class="document-filename-label">FILE</span>${escapeHtml(image.fileName)}</span>
            <span class="document-card-location">${svgIcon('folder', 'image-folder-icon')} ${escapeHtml(folderLabel)}</span>
          </span>
        </button>
        <div class="document-card-actions">
          ${resourceFavoriteButton(image)}<a class="document-card-download" href="${baseUrl}/download" download>Ã¢â€ â€œ Download</a>
          <button class="document-card-delete" type="button" data-image-delete="${escapeHtml(image.id)}">Ãƒâ€” <span>Delete</span></button>
        </div>
      </article>`;
    }).join('') : '<div class="item-empty document-empty-state"><strong>No images yet</strong>Upload a PNG, JPG, WEBP or GIF image to start this projectÃ¢â‚¬â„¢s visual library.</div>';

    list.querySelectorAll('[data-image-preview]').forEach((button) => button.addEventListener('click', () => {
      const image = images.find((item) => item.id === button.dataset.imagePreview);
      if (image) openImagePreview(project, image);
    }));
    list.querySelectorAll('[data-image-delete]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      const image = images.find((item) => item.id === button.dataset.imageDelete);
      if (image) openImageDelete(project, image);
    }));
  } catch (error) {
    const list = view.querySelector('#imageList');
    const status = view.querySelector('.document-list-status');
    if (status) status.textContent = 'Images unavailable';
    if (list) list.innerHTML = `<div class="item-empty"><strong>Images could not be loaded.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

function projectLinksUrl(project) {
  return `/api/projects/${encodeURIComponent(project.id)}/links`;
}

async function fetchProjectLinks(project) {
  const response = await fetch(`${projectLinksUrl(project)}?folderId=all`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

function safeExternalUrl(value) {
  try {
    const parsed = new URL(String(value || ''));
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) return '#';
    return parsed.href;
  } catch {
    return '#';
  }
}

async function showLinksCategory(project, type, view, home) {
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">Ã¢â€ Â ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="background:${type.soft};color:${type.tone}">${svgIcon('link', 'link-category-icon')}</span><div><h3>Links</h3><p>Websites, GitHub repositories, articles and useful references saved in this project.</p></div></div><div><button class="btn dark small" type="button" data-create-link>Ã¯Â¼â€¹ Save link</button></div></div>
    <div class="document-list-status">Loading your linksÃ¢â‚¬Â¦</div><div class="item-list document-list" id="linkList"></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => { view.classList.remove('active'); home.style.display = ''; view.innerHTML = ''; });
  view.querySelector('[data-create-link]').addEventListener('click', () => openLinkForm(project));

  try {
    const data = await fetchProjectLinks(project);
    const links = Array.isArray(data.links) ? data.links : [];
    const status = view.querySelector('.document-list-status');
    const list = view.querySelector('#linkList');
    if (!status || !list) return;
    const total = data.totalLinks ?? links.length;
    status.textContent = `${total} saved link${total === 1 ? '' : 's'}`;
    list.classList.add('document-card-grid');
    list.innerHTML = links.length ? links.map((link) => {
      const externalUrl = safeExternalUrl(link.url);
      const folderLabel = link.folderPath || 'Project root';
      const description = link.description || 'No description added yet.';
      const openAction = externalUrl !== '#'
        ? `<a class="document-card-download link-card-open" href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer">Ã¢â€ â€” Open website</a>`
        : '<span class="document-card-download">Website unavailable</span>';
      return `<article class="document-library-card link-library-card">
        <button class="document-card-preview" type="button" data-link-preview="${escapeHtml(link.id)}" aria-label="View saved link ${escapeHtml(link.title)}">
          <span class="document-card-cover link-card-cover">
            <span class="link-cover-icon">${svgIcon('link', 'link-cover-symbol')}</span>
            <span class="document-cover-side"><span class="document-cover-label">SAVED WEBSITE</span><span class="document-cover-hint">View link details ${svgIcon('arrowRight', 'link-preview-arrow')}</span></span>
            <span class="document-cover-size">${escapeHtml(link.domain || 'WEBSITE')}</span>
          </span>
          <span class="document-card-copy">
            <span class="document-card-title">${escapeHtml(link.title)}</span>
            <span class="document-card-description">${escapeHtml(description)}</span>
            <span class="document-card-filename link-card-url"><span class="document-filename-label">URL</span>${escapeHtml(link.url)}</span>
            <span class="document-card-location">${svgIcon('folder', 'link-folder-icon')} ${escapeHtml(folderLabel)}</span>
          </span>
        </button>
        <div class="document-card-actions">${resourceFavoriteButton(link)}${openAction}<button class="document-card-delete" type="button" data-link-delete="${escapeHtml(link.id)}">Ãƒâ€” <span>Delete</span></button></div>
      </article>`;
    }).join('') : '<div class="item-empty document-empty-state"><strong>No links yet</strong>Save a website, GitHub repository, article or documentation page to keep it with this project.</div>';

    list.querySelectorAll('[data-link-preview]').forEach((button) => button.addEventListener('click', () => {
      const link = links.find((item) => item.id === button.dataset.linkPreview);
      if (link) openLinkPreview(project, link);
    }));
    list.querySelectorAll('[data-link-delete]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      const link = links.find((item) => item.id === button.dataset.linkDelete);
      if (link) openLinkDelete(project, link);
    }));
  } catch (error) {
    const list = view.querySelector('#linkList');
    const status = view.querySelector('.document-list-status');
    if (status) status.textContent = 'Links unavailable';
    if (list) list.innerHTML = `<div class="item-empty"><strong>Links could not be loaded.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

async function openLinkForm(project, link = null) {
  const editing = Boolean(link);
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const folderOptions = (tree.folders || []).map((folder) => `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`).join('');
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="linkFormTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬LINKS</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="linkFormTitle" style="margin-top:18px">${editing ? 'Edit saved link' : 'Save a website'}</div><div class="modal-project-desc">Keep a useful website with the project it belongs to. Only HTTP and HTTPS addresses are accepted.</div></header>
      <div class="modal-body"><form class="form-grid" id="linkForm">
        <div class="field"><label for="linkUrl">WEBSITE URL</label><input id="linkUrl" name="url" type="url" inputmode="url" maxlength="2048" required value="${escapeHtml(link?.url || '')}" placeholder="https://example.com/documentation"></div>
        <div class="field"><label for="linkTitle">LINK TITLE</label><input id="linkTitle" name="title" maxlength="200" required value="${escapeHtml(link?.title || '')}" placeholder="e.g. API documentation"></div>
        <div class="field"><label for="linkDescription">DESCRIPTION (OPTIONAL)</label><textarea id="linkDescription" name="description" maxlength="2000" placeholder="Why this link matters to the projectÃ¢â‚¬Â¦">${escapeHtml(link?.description || '')}</textarea></div>
        <div class="field"><label for="linkFolder">SAVE INSIDE</label><select id="linkFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="form-error" id="linkFormError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">${editing ? 'Save changes' : 'Save link'}</button></div>
      </form></div>
    </section></div>`, '#linkUrl');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#linkForm');
  if (editing && link.folderId) form.elements.folderId.value = link.folderId;
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const error = modalRoot.querySelector('#linkFormError');
    error.hidden = true;
    const normalizedUrl = safeExternalUrl(form.elements.url.value.trim());
    if (normalizedUrl === '#') {
      error.textContent = 'Enter a valid website address beginning with http:// or https://.';
      error.hidden = false;
      return;
    }
    if (!form.elements.title.value.trim()) {
      error.textContent = 'Enter a title for this link.';
      error.hidden = false;
      return;
    }

    submit.disabled = true;
    submit.textContent = editing ? 'SavingÃ¢â‚¬Â¦' : 'SavingÃ¢â‚¬Â¦';
    try {
      const payload = {
        url: form.elements.url.value.trim(),
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        folderId: form.elements.folderId.value || 'root'
      };
      const endpoint = editing
        ? `${projectLinksUrl(project)}/${encodeURIComponent(link.id)}`
        : projectLinksUrl(project);
      await sendMutation(endpoint, editing ? 'PATCH' : 'POST', payload);
      closeModal();
      showToast(editing ? 'Link details updated.' : 'Link saved successfully.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'links');
    } catch (saveError) {
      error.textContent = saveError.message || 'The link could not be saved.';
      error.hidden = false;
      submit.disabled = false;
      submit.textContent = editing ? 'Save changes' : 'Save link';
    }
  });
}

function openLinkPreview(project, link) {
  const externalUrl = safeExternalUrl(link.url);
  const openAction = externalUrl !== '#'
    ? `<a class="btn dark small" href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer">Ã¢â€ â€” Open website</a>`
    : '<span class="btn light small" aria-disabled="true">Website unavailable</span>';
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal link-preview-modal" role="dialog" aria-modal="true" aria-labelledby="linkPreviewTitle">
        <header class="modal-hero document-preview-hero">
          <div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬LINKSÃ£â‚¬â‚¬/Ã£â‚¬â‚¬DETAILS</div><button class="close-btn" type="button" data-modal-close aria-label="Close details">${svgIcon('x', 'close-icon')}</button></div>
          <div class="document-preview-heading"><div><div class="modal-project-name" id="linkPreviewTitle">${escapeHtml(link.title)}</div><div class="modal-project-desc">${escapeHtml(link.domain || 'Saved website')}</div></div><span class="document-preview-type">LINK</span></div>
          <div class="document-preview-toolbar">${openAction}<button class="btn light small" id="editPreviewLink" type="button">Edit details</button><button class="btn light small document-preview-delete" id="deletePreviewLink" type="button">Delete</button></div>
        </header>
        <div class="modal-body link-preview-body">
          <div class="link-preview-panel"><span class="link-preview-label">SAVED ADDRESS</span><p class="link-preview-url">${escapeHtml(link.url)}</p><span class="link-preview-label">DESCRIPTION</span><p class="link-preview-description">${escapeHtml(link.description || 'No description added yet.')}</p><span class="link-preview-label">FOLDER</span><p class="link-preview-description">${escapeHtml(link.folderPath || 'Project root')}</p></div>
          <p class="document-preview-note">This details view does not embed third-party webpages. Open the website in a separate tab to view its live content.</p>
        </div>
      </section>
    </div>`, '[data-modal-close]');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#editPreviewLink').addEventListener('click', () => openLinkForm(project, link));
  modalRoot.querySelector('#deletePreviewLink').addEventListener('click', () => openLinkDelete(project, link));
}

function openLinkDelete(project, link) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="linkDeleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE SAVED LINK</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="linkDeleteTitle" style="margin-top:18px">Move this link out?</div><div class="modal-project-desc">${escapeHtml(link.title)}</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. The saved link record is retained for future recovery.</p><div class="form-error" id="linkDeleteError" role="alert" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmLinkDelete" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmLinkDelete');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmLinkDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const error = modalRoot.querySelector('#linkDeleteError');
    button.disabled = true;
    button.textContent = 'RemovingÃ¢â‚¬Â¦';
    error.hidden = true;
    try {
      await sendMutation(`${projectLinksUrl(project)}/${encodeURIComponent(link.id)}`, 'DELETE');
      closeModal();
      showToast('Link moved to deleted items.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'links');
    } catch (deleteError) {
      error.textContent = deleteError.message || 'The saved link could not be removed.';
      error.hidden = false;
      button.disabled = false;
      button.textContent = 'Move to deleted';
    }
  });
}


function projectChatsUrl(project) {
  return `/api/projects/${encodeURIComponent(project.id)}/chats`;
}

async function fetchProjectChats(project) {
  const response = await fetch(`${projectChatsUrl(project)}?folderId=all`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

function safeConversationUrl(value) {
  try {
    const parsed = new URL(String(value || ''));
    if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || parsed.username || parsed.password) return '#';
    return parsed.href;
  } catch {
    return '#';
  }
}

const AI_CHAT_PLATFORMS = Object.freeze({
  CHATGPT: { label: 'ChatGPT', short: 'GPT', tone: '#27866a', soft: '#e5f4ee' },
  CLAUDE: { label: 'Claude', short: 'CL', tone: '#a66a3f', soft: '#f7eee7' },
  GEMINI: { label: 'Gemini', short: 'GE', tone: '#5479b7', soft: '#eaf0fb' },
  OTHER: { label: 'Other AI', short: 'AI', tone: '#8169a8', soft: '#f0ebf8' }
});

async function showChatsCategory(project, type, view, home) {
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">Ã¢â€ Â ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="background:${type.soft};color:${type.tone}">${svgIcon('messageCircle', 'chat-category-icon')}</span><div><h3>AI Chats</h3><p>Saved ChatGPT, Claude, Gemini and other AI conversations.</p></div></div><div><button class="btn dark small" type="button" data-create-chat>Ã¯Â¼â€¹ Save conversation</button></div></div>
    <div class="document-list-status">Loading your AI conversationsÃ¢â‚¬Â¦</div><div class="item-list document-list" id="chatList"></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => { view.classList.remove('active'); home.style.display = ''; view.innerHTML = ''; });
  view.querySelector('[data-create-chat]').addEventListener('click', () => openChatForm(project));

  try {
    const data = await fetchProjectChats(project);
    const chats = Array.isArray(data.chats) ? data.chats : [];
    const status = view.querySelector('.document-list-status');
    const list = view.querySelector('#chatList');
    if (!status || !list) return;
    const total = data.totalChats ?? chats.length;
    status.textContent = `${total} saved conversation${total === 1 ? '' : 's'}`;
    list.classList.add('document-card-grid');
    list.innerHTML = chats.length ? chats.map((chat) => {
      const platform = AI_CHAT_PLATFORMS[chat.platform] || AI_CHAT_PLATFORMS.OTHER;
      const externalUrl = safeConversationUrl(chat.conversationUrl);
      const folderLabel = chat.folderPath || 'Project root';
      const description = chat.description || 'No description added yet.';
      const openAction = externalUrl !== '#'
        ? `<a class="document-card-download chat-card-open" href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer">Ã¢â€ â€” Open conversation</a>`
        : '<span class="document-card-download">Conversation unavailable</span>';
      return `<article class="document-library-card chat-library-card">
        <button class="document-card-preview" type="button" data-chat-preview="${escapeHtml(chat.id)}" aria-label="View ${escapeHtml(chat.title)}">
          <span class="document-card-cover chat-card-cover chat-platform-${chat.platform.toLowerCase()}" style="--chat-tone:${platform.tone};--chat-soft:${platform.soft}">
            <span class="chat-cover-icon">${svgIcon('messageCircle', 'chat-cover-symbol')}</span>
            <span class="document-cover-side"><span class="document-cover-label">AI CONVERSATION</span><span class="document-cover-hint">View saved details ${svgIcon('arrowRight', 'chat-preview-arrow')}</span></span>
            <span class="document-cover-size">${escapeHtml(platform.label)}</span>
          </span>
          <span class="document-card-copy">
            <span class="document-card-title">${escapeHtml(chat.title)}</span>
            <span class="document-card-description">${escapeHtml(description)}</span>
            <span class="document-card-filename chat-card-url"><span class="document-filename-label">URL</span>${escapeHtml(chat.domain || chat.conversationUrl)}</span>
            <span class="document-card-location">${svgIcon('folder', 'chat-folder-icon')} ${escapeHtml(folderLabel)}</span>
          </span>
        </button>
        <div class="document-card-actions">${resourceFavoriteButton(chat)}${openAction}<button class="document-card-delete" type="button" data-chat-delete="${escapeHtml(chat.id)}">Ãƒâ€” <span>Delete</span></button></div>
      </article>`;
    }).join('') : '<div class="item-empty document-empty-state"><strong>No AI conversations yet</strong>Save a ChatGPT, Claude, Gemini or other AI conversation to keep it with this project.</div>';

    list.querySelectorAll('[data-chat-preview]').forEach((button) => button.addEventListener('click', () => {
      const chat = chats.find((item) => item.id === button.dataset.chatPreview);
      if (chat) openChatPreview(project, chat);
    }));
    list.querySelectorAll('[data-chat-delete]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      const chat = chats.find((item) => item.id === button.dataset.chatDelete);
      if (chat) openChatDelete(project, chat);
    }));
  } catch (error) {
    const list = view.querySelector('#chatList');
    const status = view.querySelector('.document-list-status');
    if (status) status.textContent = 'AI conversations unavailable';
    if (list) list.innerHTML = `<div class="item-empty"><strong>AI conversations could not be loaded.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

async function openChatForm(project, chat = null) {
  const editing = Boolean(chat);
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const folderOptions = (tree.folders || []).map((folder) => `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`).join('');
  const platformOptions = Object.entries(AI_CHAT_PLATFORMS).map(([value, item]) => `<option value="${value}">${item.label}</option>`).join('');
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="chatFormTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬AI CHATS</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="chatFormTitle" style="margin-top:18px">${editing ? 'Edit saved conversation' : 'Save an AI conversation'}</div><div class="modal-project-desc">Keep an AI conversation link with the project it belongs to. Only HTTP and HTTPS addresses are accepted.</div></header>
      <div class="modal-body"><form class="form-grid" id="chatForm">
        <div class="field"><label for="chatPlatform">AI PLATFORM</label><select id="chatPlatform" name="platform" required>${platformOptions}</select></div>
        <div class="field"><label for="chatUrl">CONVERSATION URL</label><input id="chatUrl" name="conversationUrl" type="url" inputmode="url" maxlength="2048" required value="${escapeHtml(chat?.conversationUrl || '')}" placeholder="https://chatgpt.com/c/Ã¢â‚¬Â¦"></div>
        <div class="field"><label for="chatTitle">CONVERSATION TITLE</label><input id="chatTitle" name="title" maxlength="200" required value="${escapeHtml(chat?.title || '')}" placeholder="e.g. RUVIA model architecture discussion"></div>
        <div class="field"><label for="chatDescription">DESCRIPTION (OPTIONAL)</label><textarea id="chatDescription" name="description" maxlength="2000" placeholder="What is useful about this conversation?">${escapeHtml(chat?.description || '')}</textarea></div>
        <div class="field"><label for="chatFolder">SAVE INSIDE</label><select id="chatFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="form-error" id="chatFormError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">${editing ? 'Save changes' : 'Save conversation'}</button></div>
      </form></div>
    </section></div>`, '#chatPlatform');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#chatForm');
  if (editing) {
    form.elements.platform.value = chat.platform || 'OTHER';
    if (chat.folderId) form.elements.folderId.value = chat.folderId;
  }
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const error = modalRoot.querySelector('#chatFormError');
    error.hidden = true;
    if (safeConversationUrl(form.elements.conversationUrl.value.trim()) === '#') {
      error.textContent = 'Enter a valid HTTP or HTTPS conversation URL without embedded credentials.';
      error.hidden = false;
      return;
    }
    if (!form.elements.title.value.trim()) {
      error.textContent = 'Enter a title for this conversation.';
      error.hidden = false;
      return;
    }

    submit.disabled = true;
    submit.textContent = 'SavingÃ¢â‚¬Â¦';
    try {
      const payload = {
        platform: form.elements.platform.value,
        conversationUrl: form.elements.conversationUrl.value.trim(),
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        folderId: form.elements.folderId.value || 'root'
      };
      const endpoint = editing
        ? `${projectChatsUrl(project)}/${encodeURIComponent(chat.id)}`
        : projectChatsUrl(project);
      await sendMutation(endpoint, editing ? 'PATCH' : 'POST', payload);
      closeModal();
      showToast(editing ? 'Conversation details updated.' : 'AI conversation saved successfully.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'chats');
    } catch (saveError) {
      error.textContent = saveError.message || 'The AI conversation could not be saved.';
      error.hidden = false;
      submit.disabled = false;
      submit.textContent = editing ? 'Save changes' : 'Save conversation';
    }
  });
}

function openChatPreview(project, chat) {
  const externalUrl = safeConversationUrl(chat.conversationUrl);
  const platform = AI_CHAT_PLATFORMS[chat.platform] || AI_CHAT_PLATFORMS.OTHER;
  const openAction = externalUrl !== '#'
    ? `<a class="btn dark small" href="${escapeHtml(externalUrl)}" target="_blank" rel="noopener noreferrer">Ã¢â€ â€” Open conversation</a>`
    : '<span class="btn light small" aria-disabled="true">Conversation unavailable</span>';
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal chat-preview-modal" role="dialog" aria-modal="true" aria-labelledby="chatPreviewTitle">
        <header class="modal-hero document-preview-hero">
          <div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬AI CHATSÃ£â‚¬â‚¬/Ã£â‚¬â‚¬DETAILS</div><button class="close-btn" type="button" data-modal-close aria-label="Close details">${svgIcon('x', 'close-icon')}</button></div>
          <div class="document-preview-heading"><div><div class="modal-project-name" id="chatPreviewTitle">${escapeHtml(chat.title)}</div><div class="modal-project-desc">${escapeHtml(platform.label)}</div></div><span class="document-preview-type">AI CHAT</span></div>
          <div class="document-preview-toolbar">${openAction}<button class="btn light small" id="editPreviewChat" type="button">Edit details</button><button class="btn light small document-preview-delete" id="deletePreviewChat" type="button">Delete</button></div>
        </header>
        <div class="modal-body chat-preview-body">
          <div class="chat-preview-panel"><span class="chat-preview-label">AI PLATFORM</span><p class="chat-preview-value">${escapeHtml(platform.label)}</p><span class="chat-preview-label">CONVERSATION URL</span><p class="chat-preview-url">${escapeHtml(chat.conversationUrl)}</p><span class="chat-preview-label">DESCRIPTION</span><p class="chat-preview-description">${escapeHtml(chat.description || 'No description added yet.')}</p><span class="chat-preview-label">FOLDER</span><p class="chat-preview-description">${escapeHtml(chat.folderPath || 'Project root')}</p></div>
          <p class="document-preview-note">This details view does not embed third-party AI conversations. Open the original conversation in a separate tab.</p>
        </div>
      </section>
    </div>`, '[data-modal-close]');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#editPreviewChat').addEventListener('click', () => openChatForm(project, chat));
  modalRoot.querySelector('#deletePreviewChat').addEventListener('click', () => openChatDelete(project, chat));
}

function openChatDelete(project, chat) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="chatDeleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE AI CONVERSATION</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="chatDeleteTitle" style="margin-top:18px">Move this conversation out?</div><div class="modal-project-desc">${escapeHtml(chat.title)}</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. The saved conversation record is retained for future recovery.</p><div class="form-error" id="chatDeleteError" role="alert" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmChatDelete" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmChatDelete');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmChatDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const error = modalRoot.querySelector('#chatDeleteError');
    button.disabled = true;
    button.textContent = 'RemovingÃ¢â‚¬Â¦';
    error.hidden = true;
    try {
      await sendMutation(`${projectChatsUrl(project)}/${encodeURIComponent(chat.id)}`, 'DELETE');
      closeModal();
      showToast('AI conversation moved to deleted items.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'chats');
    } catch (deleteError) {
      error.textContent = deleteError.message || 'The saved conversation could not be removed.';
      error.hidden = false;
      button.disabled = false;
      button.textContent = 'Move to deleted';
    }
  });
}


// PHASE 12: AI CHAT MANAGEMENT UI
function uploadRawImage(url, file, csrfToken, progressCallback) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', url, true);
    request.withCredentials = true;
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    request.setRequestHeader('X-CSRF-Token', csrfToken);
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) progressCallback(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      let body;
      try { body = JSON.parse(request.responseText); } catch { body = null; }
      if (request.status === 401) {
        window.location.replace('/login');
        reject(new Error('Your workspace session has expired.'));
        return;
      }
      if (request.status < 200 || request.status >= 300 || body?.success !== true) {
        reject(new Error(body?.error?.message || 'The image could not be uploaded.'));
        return;
      }
      resolve(body.data || {});
    });
    request.addEventListener('error', () => reject(new Error('The upload connection was interrupted.')));
    request.addEventListener('abort', () => reject(new Error('The upload was cancelled.')));
    request.send(file);
  });
}

async function openImageUpload(project) {
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const folderOptions = (tree.folders || []).map((folder) => `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`).join('');
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="imageUploadTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬IMAGES</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="imageUploadTitle" style="margin-top:18px">Upload an image</div><div class="modal-project-desc">Add a PNG, JPG, WEBP or GIF image to your private project library.</div></header>
      <div class="modal-body"><form class="form-grid" id="imageUploadForm">
        <div class="field"><label for="imageFile">IMAGE FILE</label><input id="imageFile" name="file" type="file" accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" required><small class="document-field-hint">PNG, JPG, JPEG, WEBP or GIF Ã‚Â· maximum 8 MB Ã‚Â· SVG is not supported</small></div>
        <div class="image-upload-preview" id="imageUploadPreview" hidden><img id="imageUploadPreviewImg" alt="Selected image preview"></div>
        <div class="field"><label for="imageTitle">IMAGE TITLE</label><input id="imageTitle" name="title" maxlength="200" required placeholder="e.g. Dashboard wireframe"></div>
        <div class="field"><label for="imageDescription">DESCRIPTION (OPTIONAL)</label><textarea id="imageDescription" name="description" maxlength="2000" placeholder="Add useful context for laterÃ¢â‚¬Â¦"></textarea></div>
        <div class="field"><label for="imageFolder">SAVE INSIDE</label><select id="imageFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="document-upload-progress" id="imageUploadProgress" hidden><div class="document-progress-track"><span id="imageProgressBar"></span></div><span id="imageProgressText">Preparing uploadÃ¢â‚¬Â¦</span></div>
        <div class="form-error" id="imageUploadError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Upload image</button></div>
      </form></div>
    </section></div>`, '#imageFile');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      closeModal();
    }
  });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#imageUploadForm');
  const fileInput = form.elements.file;
  const previewRegion = modalRoot.querySelector('#imageUploadPreview');
  const previewImage = modalRoot.querySelector('#imageUploadPreviewImg');
  let previewObjectUrl = null;
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(file);
    previewImage.src = previewObjectUrl;
    previewRegion.hidden = false;
    if (!form.elements.title.value.trim()) form.elements.title.value = file.name.replace(/\.[^.]+$/, '').trim();
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = fileInput.files?.[0];
    const error = modalRoot.querySelector('#imageUploadError');
    const submit = form.querySelector('[type="submit"]');
    const progress = modalRoot.querySelector('#imageUploadProgress');
    const progressBar = modalRoot.querySelector('#imageProgressBar');
    const progressText = modalRoot.querySelector('#imageProgressText');
    error.hidden = true;
    if (!file) { error.textContent = 'Choose an image file.'; error.hidden = false; return; }
    if (file.size > 8 * 1024 * 1024) { error.textContent = 'Images must be 8 MB or smaller.'; error.hidden = false; return; }
    if (!/\.(png|jpe?g|webp|gif)$/i.test(file.name)) { error.textContent = 'Only PNG, JPG, JPEG, WEBP and GIF images are supported.'; error.hidden = false; return; }
    if (!form.elements.title.value.trim()) { error.textContent = 'Enter an image title.'; error.hidden = false; return; }

    submit.disabled = true; submit.textContent = 'UploadingÃ¢â‚¬Â¦'; fileInput.disabled = true; progress.hidden = false;
    try {
      const params = new URLSearchParams({
        filename: file.name,
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        folderId: form.elements.folderId.value || 'root'
      });
      const csrfToken = await getCsrfToken();
      await uploadRawImage(`${projectImagesUrl(project)}?${params.toString()}`, file, csrfToken, (percentage) => {
        progressBar.style.width = `${percentage}%`;
        progressText.textContent = `Uploading Ã‚Â· ${percentage}%`;
      });
      progressBar.style.width = '100%'; progressText.textContent = 'Image saved';
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      closeModal(); showToast('Image uploaded successfully.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'images');
    } catch (uploadError) {
      error.textContent = uploadError.message || 'The image could not be uploaded.';
      error.hidden = false; submit.disabled = false; submit.textContent = 'Upload image'; fileInput.disabled = false;
      progressText.textContent = 'Upload failed';
    }
  });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', () => {
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
  }));
}

function openImagePreview(project, image) {
  const baseUrl = `${projectImagesUrl(project)}/${encodeURIComponent(image.id)}`;
  const previewUrl = `${baseUrl}/preview`;
  const downloadUrl = `${baseUrl}/download`;
  const extension = String(image.fileName || '').split('.').pop().toUpperCase();
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal image-preview-modal" role="dialog" aria-modal="true" aria-labelledby="imagePreviewTitle">
        <header class="modal-hero document-preview-hero">
          <div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬IMAGESÃ£â‚¬â‚¬/Ã£â‚¬â‚¬PREVIEW</div><button class="close-btn" id="closeImagePreview" type="button" data-modal-close aria-label="Close preview">${svgIcon('x', 'close-icon')}</button></div>
          <div class="document-preview-heading"><div><div class="modal-project-name" id="imagePreviewTitle">${escapeHtml(image.title)}</div><div class="modal-project-desc">${escapeHtml(image.fileName)} Ã‚Â· ${formatDocumentSize(image.fileSize)}</div></div><span class="document-preview-type">${escapeHtml(extension || 'IMAGE')}</span></div>
          <div class="document-preview-toolbar"><a class="btn dark small" href="${downloadUrl}" download>Ã¢â€ â€œ Download original</a><button class="btn light small" id="editPreviewImage" type="button">Edit details</button><button class="btn light small document-preview-delete" id="deletePreviewImage" type="button">Delete</button></div>
        </header>
        <div class="modal-body image-preview-body"><img class="image-preview-full" src="${previewUrl}" alt="${escapeHtml(image.title)}"><p class="document-preview-note">Private image preview Ã‚Â· Only your authenticated workspace can access this image.</p></div>
      </section>
    </div>`, '#closeImagePreview');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#editPreviewImage').addEventListener('click', () => openImageEdit(project, image));
  modalRoot.querySelector('#deletePreviewImage').addEventListener('click', () => openImageDelete(project, image));
}

function openImageEdit(project, image) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="imageEditTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">IMAGE DETAILS</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="imageEditTitle" style="margin-top:18px">Edit image</div><div class="modal-project-desc">${escapeHtml(image.fileName)}</div></header>
      <div class="modal-body"><form id="imageEditForm" class="form-grid"><div class="field"><label for="imageEditName">TITLE</label><input id="imageEditName" name="title" maxlength="200" required value="${escapeHtml(image.title)}"></div><div class="field"><label for="imageEditDescription">DESCRIPTION</label><textarea id="imageEditDescription" name="description" maxlength="2000">${escapeHtml(image.description || '')}</textarea></div><div class="form-error" id="imageEditError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Save changes</button></div></form></div>
    </section></div>`, '#imageEditName');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#imageEditForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget; const submit = form.querySelector('[type="submit"]'); const error = modalRoot.querySelector('#imageEditError');
    submit.disabled = true; submit.textContent = 'SavingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      await sendMutation(`${projectImagesUrl(project)}/${encodeURIComponent(image.id)}`, 'PATCH', {
        title: form.elements.title.value, description: form.elements.description.value
      });
      closeModal(); showToast('Image details updated.');
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject); await showProjectCategory(latestProject, 'images');
    } catch (saveError) {
      error.textContent = saveError.message || 'Image details could not be saved.'; error.hidden = false; submit.disabled = false; submit.textContent = 'Save changes';
    }
  });
}

function openImageDelete(project, image) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="imageDeleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE IMAGE</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="imageDeleteTitle" style="margin-top:18px">Move this image out?</div><div class="modal-project-desc">${escapeHtml(image.title)}</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. The private original image is retained for future recovery.</p><div class="form-error" id="imageDeleteError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmImageDelete" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmImageDelete');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmImageDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget; const error = modalRoot.querySelector('#imageDeleteError');
    button.disabled = true; button.textContent = 'RemovingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      await sendMutation(`${projectImagesUrl(project)}/${encodeURIComponent(image.id)}`, 'DELETE');
      closeModal(); showToast('Image moved to deleted items.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject); await showProjectCategory(latestProject, 'images');
    } catch (deleteError) {
      error.textContent = deleteError.message || 'Image could not be removed.'; error.hidden = false; button.disabled = false; button.textContent = 'Move to deleted';
    }
  });
}

function uploadRawDocument(url, file, csrfToken, progressCallback) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', url, true);
    request.withCredentials = true;
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    request.setRequestHeader('X-CSRF-Token', csrfToken);
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) progressCallback(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      let body;
      try { body = JSON.parse(request.responseText); } catch { body = null; }
      if (request.status === 401) {
        window.location.replace('/login');
        reject(new Error('Your workspace session has expired.'));
        return;
      }
      if (request.status < 200 || request.status >= 300 || body?.success !== true) {
        reject(new Error(body?.error?.message || 'The document could not be uploaded.'));
        return;
      }
      resolve(body.data || {});
    });
    request.addEventListener('error', () => reject(new Error('The upload connection was interrupted.')));
    request.addEventListener('abort', () => reject(new Error('The upload was cancelled.')));
    request.send(file);
  });
}

async function openDocumentUpload(project) {
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const folderOptions = (tree.folders || []).map((folder) => `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`).join('');
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="documentUploadTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬DOCUMENTS</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="documentUploadTitle" style="margin-top:18px">Upload a document</div><div class="modal-project-desc">Add a PDF, DOCX or TXT document to your private project library.</div></header>
      <div class="modal-body"><form class="form-grid" id="documentUploadForm">
        <div class="field"><label for="documentFile">DOCUMENT FILE</label><input id="documentFile" name="file" type="file" accept=".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain" required><small class="document-field-hint">PDF, DOCX or TXT Ã‚Â· maximum 4 MB</small></div>
        <div class="field"><label for="documentTitle">DOCUMENT TITLE</label><input id="documentTitle" name="title" maxlength="200" required placeholder="e.g. Project requirements"></div>
        <div class="field"><label for="documentDescription">DESCRIPTION (OPTIONAL)</label><textarea id="documentDescription" name="description" maxlength="2000" placeholder="Add useful context for laterÃ¢â‚¬Â¦"></textarea></div>
        <div class="field"><label for="documentFolder">SAVE INSIDE</label><select id="documentFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="document-upload-progress" id="documentUploadProgress" hidden><div class="document-progress-track"><span id="documentProgressBar"></span></div><span id="documentProgressText">Preparing uploadÃ¢â‚¬Â¦</span></div>
        <div class="form-error" id="documentUploadError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Upload document</button></div>
      </form></div>
    </section></div>`, '#documentFile');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#documentUploadForm');
  const fileInput = form.elements.file;
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const title = file.name.replace(/\.[^.]+$/, '').trim();
    if (!form.elements.title.value.trim()) form.elements.title.value = title;
  });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = fileInput.files?.[0];
    const error = modalRoot.querySelector('#documentUploadError');
    const submit = form.querySelector('[type="submit"]');
    const progress = modalRoot.querySelector('#documentUploadProgress');
    const progressBar = modalRoot.querySelector('#documentProgressBar');
    const progressText = modalRoot.querySelector('#documentProgressText');
    error.hidden = true;
    if (!file) { error.textContent = 'Choose a document file.'; error.hidden = false; return; }
    if (file.size > 4 * 1024 * 1024) { error.textContent = 'Documents must be 4 MB or smaller.'; error.hidden = false; return; }
    if (!/\.(pdf|docx|txt)$/i.test(file.name)) { error.textContent = 'Only PDF, DOCX and TXT files are supported.'; error.hidden = false; return; }
    if (!form.elements.title.value.trim()) { error.textContent = 'Enter a document title.'; error.hidden = false; return; }

    submit.disabled = true; submit.textContent = 'UploadingÃ¢â‚¬Â¦';
    fileInput.disabled = true; progress.hidden = false;
    try {
      const params = new URLSearchParams({
        filename: file.name,
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        folderId: form.elements.folderId.value || 'root'
      });
      const csrfToken = await getCsrfToken();
      await uploadRawDocument(`${projectDocumentsUrl(project)}?${params.toString()}`, file, csrfToken, (percentage) => {
        progressBar.style.width = `${percentage}%`;
        progressText.textContent = `Uploading Ã‚Â· ${percentage}%`;
      });
      progressBar.style.width = '100%'; progressText.textContent = 'Document saved';
      closeModal();
      showToast('Document uploaded successfully.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'documents');
    } catch (uploadError) {
      error.textContent = uploadError.message || 'The document could not be uploaded.';
      error.hidden = false; submit.disabled = false; submit.textContent = 'Upload document'; fileInput.disabled = false;
      progressText.textContent = 'Upload failed';
    }
  });
}

function openDocumentPreview(project, document) {
  const baseUrl = `${projectDocumentsUrl(project)}/${encodeURIComponent(document.id)}`;
  const previewUrl = `${baseUrl}/preview`;
  const downloadUrl = `${baseUrl}/download`;
  const extension = String(document.fileName || '').split('.').pop().toUpperCase();
  const docxNote = extension === 'DOCX'
    ? 'This preview shows the document text. Download the original DOCX to retain its full formatting.'
    : 'Private preview Ã‚Â· Only you can access this document.';

  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal document-preview-modal" role="dialog" aria-modal="true" aria-labelledby="documentPreviewTitle">
        <header class="modal-hero document-preview-hero">
          <div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬DOCUMENTSÃ£â‚¬â‚¬/Ã£â‚¬â‚¬PREVIEW</div><button class="close-btn" id="closeDocumentPreview" type="button" data-modal-close aria-label="Close preview">${svgIcon('x', 'close-icon')}</button></div>
          <div class="document-preview-heading"><div><div class="modal-project-name" id="documentPreviewTitle">${escapeHtml(document.title)}</div><div class="modal-project-desc">${escapeHtml(document.fileName)} Ã‚Â· ${formatDocumentSize(document.fileSize)}</div></div><span class="document-preview-type">${escapeHtml(extension || 'FILE')}</span></div>
          <div class="document-preview-toolbar"><a class="btn dark small" href="${downloadUrl}" download>Ã¢â€ â€œ Download original</a><button class="btn light small" id="editPreviewDocument" type="button">Edit details</button><button class="btn light small document-preview-delete" id="deletePreviewDocument" type="button">Delete</button></div>
        </header>
        <div class="modal-body document-preview-body">
          <iframe class="document-preview-frame" src="${previewUrl}" title="Preview of ${escapeHtml(document.fileName)}" referrerpolicy="no-referrer"></iframe>
          <p class="document-preview-note">${docxNote}</p>
        </div>
      </section>
    </div>`, '#closeDocumentPreview');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#editPreviewDocument').addEventListener('click', () => openDocumentEdit(project, document));
  modalRoot.querySelector('#deletePreviewDocument').addEventListener('click', () => openDocumentDelete(project, document));
}

function openDocumentEdit(project, document) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="documentEditTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">DOCUMENT DETAILS</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="documentEditTitle" style="margin-top:18px">Edit document</div><div class="modal-project-desc">${escapeHtml(document.fileName)}</div></header>
      <div class="modal-body"><form id="documentEditForm" class="form-grid"><div class="field"><label for="documentEditName">TITLE</label><input id="documentEditName" name="title" maxlength="200" required value="${escapeHtml(document.title)}"></div><div class="field"><label for="documentEditDescription">DESCRIPTION</label><textarea id="documentEditDescription" name="description" maxlength="2000">${escapeHtml(document.description || '')}</textarea></div><div class="form-error" id="documentEditError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Save changes</button></div></form></div>
    </section></div>`, '#documentEditName');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#documentEditForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget; const submit = form.querySelector('[type="submit"]'); const error = modalRoot.querySelector('#documentEditError');
    submit.disabled = true; submit.textContent = 'SavingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      await sendMutation(`${projectDocumentsUrl(project)}/${encodeURIComponent(document.id)}`, 'PATCH', {
        title: form.elements.title.value, description: form.elements.description.value
      });
      closeModal(); showToast('Document details updated.');
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject); await showProjectCategory(latestProject, 'documents');
    } catch (saveError) {
      error.textContent = saveError.message || 'Document details could not be saved.'; error.hidden = false; submit.disabled = false; submit.textContent = 'Save changes';
    }
  });
}

function openDocumentDelete(project, document) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="documentDeleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE DOCUMENT</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="documentDeleteTitle" style="margin-top:18px">Move this document out?</div><div class="modal-project-desc">${escapeHtml(document.title)}</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. The private original file is retained for future recovery.</p><div class="form-error" id="documentDeleteError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmDocumentDelete" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmDocumentDelete');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmDocumentDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget; const error = modalRoot.querySelector('#documentDeleteError');
    button.disabled = true; button.textContent = 'RemovingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      await sendMutation(`${projectDocumentsUrl(project)}/${encodeURIComponent(document.id)}`, 'DELETE');
      closeModal(); showToast('Document moved to deleted items.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject); await showProjectCategory(latestProject, 'documents');
    } catch (deleteError) {
      error.textContent = deleteError.message || 'Document could not be removed.'; error.hidden = false; button.disabled = false; button.textContent = 'Move to deleted';
    }
  });
}

async function loadRecentDocumentCards() {
  try {
    const response = await fetch('/api/documents/recent', { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    const data = await readJson(response);
    const rows = Array.isArray(data.documents) ? data.documents : [];
    projectGrid.innerHTML = rows.length ? `<section class="panel recent-view-panel"><div class="panel-head"><div class="panel-title">Recently added documents</div><span class="muted">${rows.length} latest</span></div>${rows.map((document) => `<button class="resource-row" type="button" data-recent-project="${escapeHtml(document.projectId)}"><span class="resource-icon">Ã¢â€“Â¤</span><span class="quick-copy"><span class="resource-name">${escapeHtml(document.title)}</span><span class="resource-sub">${escapeHtml(document.projectName)} Ã‚Â· ${escapeHtml(document.fileName)}</span></span><span class="resource-tag">DOC</span></button>`).join('')}</section>` : '<div class="empty-projects"><strong>No recent documents yet.</strong>Upload a document from a project workspace and it will appear here.</div>';
    projectGrid.querySelectorAll('[data-recent-project]').forEach((button) => button.addEventListener('click', async () => {
      const project = projects.find((item) => item.id === button.dataset.recentProject);
      if (project) { await openProjectWorkspace(project); await showProjectCategory(project, 'documents'); }
    }));
  } catch (error) {
    projectGrid.innerHTML = `<div class="empty-projects"><strong>Recent documents unavailable.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

function folderBreadcrumbs(project, crumbs) {
  return `<button type="button" data-folder-parent="root">${escapeHtml(project.name)}</button>` +
    (crumbs || []).map((crumb, index) => `<span>Ã¢â‚¬Âº</span><button type="button" data-folder-parent="${escapeHtml(crumb.id)}" ${index === crumbs.length - 1 ? 'aria-current="page"' : ''}>${escapeHtml(crumb.name)}</button>`).join('');
}

async function openFolderManager(project, parentFolderId = null) {
  let data;
  try { data = await fetchFolders(project, parentFolderId); }
  catch (error) { showToast(error.message || 'Folders could not be loaded.'); return; }
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal folder-manager-modal" role="dialog" aria-modal="true" aria-labelledby="folderManagerTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">PROJECT ${String(project.projectNumber || '').padStart(2, '0')}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬FOLDERS</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div>
        <div class="modal-project-name" id="folderManagerTitle" style="margin-top:18px">${escapeHtml(project.name)}</div><div class="modal-project-desc">Your folder structure</div></header>
      <div class="modal-body"><nav class="folder-crumbs" aria-label="Folder location">${folderBreadcrumbs(project, data.breadcrumbs)}</nav>
        <div class="folder-toolbar"><div><div class="modal-section-title">Folders</div><div class="modal-section-sub">${data.totalFolders || 0} folders in this project</div></div><button class="btn dark small" type="button" id="createFolderButton">Ã¯Â¼â€¹ New folder</button></div>
        <div class="folder-list" id="folderList">${renderFolderRows(data.folders || [])}</div></div>
    </section></div>`, '[data-modal-close]');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelectorAll('[data-folder-parent]').forEach((button) => button.addEventListener('click', () => openFolderManager(project, button.dataset.folderParent === 'root' ? null : button.dataset.folderParent)));
  modalRoot.querySelector('#createFolderButton').addEventListener('click', () => openFolderForm(project, parentFolderId, null));
  modalRoot.querySelectorAll('[data-folder-open]').forEach((button) => button.addEventListener('click', () => openFolderManager(project, button.dataset.folderOpen)));
  modalRoot.querySelectorAll('[data-folder-rename]').forEach((button) => button.addEventListener('click', () => {
    const folder = (data.folders || []).find((item) => item.id === button.dataset.folderRename);
    if (folder) openFolderForm(project, parentFolderId, folder);
  }));
  modalRoot.querySelectorAll('[data-folder-move]').forEach((button) => button.addEventListener('click', () => {
    const folder = (data.folders || []).find((item) => item.id === button.dataset.folderMove);
    if (folder) openFolderMove(project, parentFolderId, folder);
  }));
  modalRoot.querySelectorAll('[data-folder-delete]').forEach((button) => button.addEventListener('click', () => {
    const folder = (data.folders || []).find((item) => item.id === button.dataset.folderDelete);
    if (folder) openFolderDelete(project, parentFolderId, folder);
  }));
}

function renderFolderRows(folders) {
  if (!folders.length) return '<div class="folder-empty">No folders at this level yet. Create a folder to start organizing this project.</div>';
  return folders.map((folder) => `<article class="folder-row"><button class="folder-open" type="button" data-folder-open="${escapeHtml(folder.id)}"><span class="resource-icon">Ã¢â€“Â°</span><span><strong>${escapeHtml(folder.name)}</strong><small>${folder.childCount || 0} subfolders</small></span><span style="margin-left:auto">Ã¢â‚¬Âº</span></button><div class="folder-row-actions"><button type="button" data-folder-rename="${escapeHtml(folder.id)}" title="Rename">Ã¢Å“Å½</button><button type="button" data-folder-move="${escapeHtml(folder.id)}" title="Move">Ã¢â€ â€”</button><button class="danger" type="button" data-folder-delete="${escapeHtml(folder.id)}" title="Delete empty folder">Ãƒâ€”</button></div></article>`).join('');
}

function openFolderForm(project, parentFolderId, folder = null) {
  const editing = Boolean(folder);
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="folderFormTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${editing ? 'RENAME FOLDER' : 'NEW FOLDER'}</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="folderFormTitle" style="margin-top:18px">${editing ? 'Rename folder' : 'Create a folder'}</div><div class="modal-project-desc">${editing ? 'Choose a new name for this folder.' : 'Folders can contain more folders at any depth.'}</div></header>
      <div class="modal-body"><form id="folderForm" class="form-grid"><div class="field"><label for="folderName">FOLDER NAME</label><input id="folderName" name="name" required maxlength="120" value="${escapeHtml(folder?.name || '')}" placeholder="e.g. UI References"></div><div class="form-error" id="folderFormError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">${editing ? 'Save name' : 'Create folder'}</button></div></form></div>
    </section></div>`, '#folderName');
  modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#folderForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const error = modalRoot.querySelector('#folderFormError');
    submit.disabled = true; submit.textContent = editing ? 'SavingÃ¢â‚¬Â¦' : 'CreatingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      const url = editing ? `${projectFolderUrl(project)}/${encodeURIComponent(folder.id)}` : projectFolderUrl(project);
      await sendMutation(url, editing ? 'PATCH' : 'POST', editing ? { name: form.elements.name.value } : { name: form.elements.name.value, parentFolderId });
      showToast(editing ? 'Folder renamed.' : 'Folder created.');
      await openFolderManager(project, parentFolderId);
    } catch (err) {
      error.textContent = err.message || 'Folder could not be saved.'; error.hidden = false; submit.disabled = false; submit.textContent = editing ? 'Save name' : 'Create folder';
    }
  });
}

async function openFolderMove(project, returnParentId, folder) {
  let tree;
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder destinations could not be loaded.'); return; }
  const blocked = new Set([folder.id, ...(tree.folders || []).filter((item) => (item.ancestorIds || []).includes(folder.id)).map((item) => item.id)]);
  const options = (tree.folders || []).filter((item) => !blocked.has(item.id)).map((item) => `<option value="${escapeHtml(item.id)}">${escapeHtml(item.path || item.name)}</option>`).join('');
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="moveFolderTitle"><header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">MOVE FOLDER</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="moveFolderTitle" style="margin-top:18px">Choose a new home.</div><div class="modal-project-desc">Moving ${escapeHtml(folder.name)} also updates the paths of its subfolders.</div></header>
      <div class="modal-body"><form id="moveFolderForm" class="form-grid"><div class="field"><label for="folderDestination">DESTINATION</label><select id="folderDestination"><option value="">Project root</option>${options}</select></div><div class="form-error" id="moveFolderError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Move folder</button></div></form></div></section></div>`, '#folderDestination');
  modalRoot.querySelector('#folderDestination').value = folder.parentFolderId || '';
  modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#moveFolderForm').addEventListener('submit', async (event) => {
    event.preventDefault(); const button = event.currentTarget.querySelector('[type="submit"]'); const error = modalRoot.querySelector('#moveFolderError');
    button.disabled = true; button.textContent = 'MovingÃ¢â‚¬Â¦';
    try { await sendMutation(`${projectFolderUrl(project)}/${encodeURIComponent(folder.id)}`, 'PATCH', { parentFolderId: modalRoot.querySelector('#folderDestination').value || null }); showToast('Folder moved.'); await openFolderManager(project, returnParentId); }
    catch (err) { error.textContent = err.message || 'Folder could not be moved.'; error.hidden = false; button.disabled = false; button.textContent = 'Move folder'; }
  });
}

function openFolderDelete(project, parentFolderId, folder) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="deleteFolderTitle"><header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">DELETE FOLDER</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="deleteFolderTitle" style="margin-top:18px">Move this folder out?</div><div class="modal-project-desc">${escapeHtml(folder.name)}</div></header>
      <div class="modal-body"><p class="item-empty">Only an empty folder can be deleted. Folders containing subfolders or resources must be emptied first. This is a soft delete.</p><div class="form-error" id="deleteFolderError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmFolderDelete" type="button">Move to deleted</button></div></div></section></div>`, '#confirmFolderDelete');
  modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmFolderDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget; const error = modalRoot.querySelector('#deleteFolderError'); button.disabled = true; button.textContent = 'RemovingÃ¢â‚¬Â¦';
    try { await sendMutation(`${projectFolderUrl(project)}/${encodeURIComponent(folder.id)}`, 'DELETE'); showToast('Empty folder moved to deleted.'); await openFolderManager(project, parentFolderId); }
    catch (err) { error.textContent = err.message || 'Folder could not be removed.'; error.hidden = false; button.disabled = false; button.textContent = 'Move to deleted'; }
  });
}

async function lockWorkspace() {
  if (!logoutButton) return;
  logoutButton.disabled = true;
  try {
    await sendMutation('/api/auth/logout', 'POST', {});
    window.location.replace('/login');
  } catch (error) {
    logoutButton.disabled = false;
    showToast(error.message || 'Unable to lock the workspace.');
  }
}

function resourceFavoriteButton(resource) {
  const favorite = resource.isFavorite === true;
  return `<button class="resource-favorite-toggle ${favorite ? 'is-favorite' : ''}" type="button" data-resource-favorite="${escapeHtml(resource.id)}" data-resource-favorite-state="${favorite}" aria-pressed="${favorite}" title="${favorite ? 'Remove from favorites' : 'Add to favorites'}">${svgIcon('star', 'resource-favorite-icon')}<span>${favorite ? 'Saved' : 'Favorite'}</span></button>`;
}

const DISCOVERY_TYPES = Object.freeze([
  ['all', 'Everything'], ['projects', 'Projects'], ['documents', 'Documents'], ['images', 'Images'],
  ['links', 'Links'], ['chats', 'AI Chats'], ['archives', 'Archives'], ['notes', 'Notes']
]);
const DISCOVERY_ICONS = Object.freeze({
  documents: 'fileText', images: 'image', links: 'link', chats: 'messageCircle', archives: 'archive', notes: 'stickyNote'
});

function discoveryShellMarkup(mode) {
  const typeOptions = DISCOVERY_TYPES.map(([value, label]) =>
    `<option value="${value}" ${discoveryType === value ? 'selected' : ''}>${label}</option>`
  ).join('');
  return `<div class="discovery-page" data-discovery-mode="${mode}">
    <div class="discovery-toolbar">
      <label class="discovery-filter"><span>TYPE</span><select id="discoveryType" data-discovery-type>${typeOptions}</select></label>
      <label class="discovery-filter"><span>SORT BY</span><select id="discoverySort" data-discovery-sort><option value="recent" ${discoverySort === 'recent' ? 'selected' : ''}>Recently updated</option><option value="oldest" ${discoverySort === 'oldest' ? 'selected' : ''}>Oldest updated</option><option value="title" ${discoverySort === 'title' ? 'selected' : ''}>Title A–Z</option></select></label>
    </div>
    <div class="discovery-status" id="discoveryStatus">${mode === 'favorites' ? 'Loading favorites...' : 'Searching...'}</div>
    <section class="discovery-section" id="discoveryProjectSection"><div class="discovery-section-head"><strong>Projects</strong><span id="discoveryProjectCount">0</span></div><div class="discovery-project-grid document-card-grid" id="discoveryProjectResults"></div></section>
    <section class="discovery-section" id="discoveryResourceSection"><div class="discovery-section-head"><strong>Saved resources</strong><span id="discoveryResourceCount">0</span></div><div class="discovery-resource-grid document-card-grid" id="discoveryResourceResults"></div></section>
  </div>`;
}

function discoveryResourceCard(resource) {
  const icon = DISCOVERY_ICONS[resource.type] || 'fileText';
  const projectLabel = resource.projectName || 'Project';
  const location = resource.folderPath || 'Project root';
  const preview = resource.previewText || resource.typeLabel || 'Saved resource';
  const meta = resource.domain || resource.fileName || resource.platform || resource.contentFormat || resource.typeLabel;
  return `<article class="document-library-card discovery-resource-card">
    <button class="document-card-preview" type="button" data-discovery-open="${escapeHtml(resource.id)}" data-discovery-project="${escapeHtml(resource.projectId)}" data-discovery-type="${escapeHtml(resource.type)}" aria-label="Open ${escapeHtml(resource.title)} in ${escapeHtml(projectLabel)}">
      <span class="document-card-cover discovery-resource-cover discovery-cover-${escapeHtml(resource.type)}">
        <span class="discovery-resource-icon">${svgIcon(icon, 'discovery-type-icon')}</span>
        <span class="document-cover-side"><span class="document-cover-label">${escapeHtml(resource.typeLabel || 'RESOURCE').toUpperCase()}</span><span class="document-cover-hint">Open saved item ${svgIcon('arrowRight', 'discovery-open-arrow')}</span></span>
        <span class="document-cover-size">${escapeHtml(resource.typeLabel || 'RESOURCE')}</span>
      </span>
      <span class="document-card-copy"><span class="document-card-title">${escapeHtml(resource.title)}</span><span class="document-card-description">${escapeHtml(resource.description || preview)}</span><span class="document-card-filename"><span class="document-filename-label">PROJECT</span>${escapeHtml(projectLabel)}</span><span class="document-card-location">${svgIcon('folder', 'discovery-folder-icon')} ${escapeHtml(location)}${meta ? ` · ${escapeHtml(meta)}` : ''}</span></span>
    </button>
    <div class="document-card-actions"><span class="discovery-resource-kind">${escapeHtml(resource.typeLabel || 'Resource')}</span>${resourceFavoriteButton(resource)}</div>
  </article>`;
}

function attachDiscoveryFilters(mode) {
  const type = projectGrid.querySelector('[data-discovery-type]');
  const sort = projectGrid.querySelector('[data-discovery-sort]');
  type?.addEventListener('change', () => { discoveryType = type.value; loadDiscoveryItems(mode); });
  sort?.addEventListener('change', () => { discoverySort = sort.value; loadDiscoveryItems(mode); });
}

async function loadDiscoveryItems(mode) {
  const requestId = ++discoveryRequestSequence;
  const status = projectGrid.querySelector('#discoveryStatus');
  if (status) status.textContent = mode === 'favorites' ? 'Loading your favorites...' : 'Searching your workspace...';
  await new Promise((resolve) => window.setTimeout(resolve, 180));
  if (requestId !== discoveryRequestSequence || currentView !== mode) return;
  const params = new URLSearchParams({ type: discoveryType, sort: discoverySort });
  const endpoint = mode === 'favorites' ? `/api/favorites?${params}` : `/api/search?${params}&q=${encodeURIComponent(searchText)}`;
  try {
    const response = await fetch(endpoint, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' } });
    const data = await readJson(response);
    if (requestId !== discoveryRequestSequence || currentView !== mode) return;
    const projectRows = Array.isArray(data.projects) ? data.projects : [];
    const resourceRows = Array.isArray(data.resources) ? data.resources : [];
    const projectSection = projectGrid.querySelector('#discoveryProjectSection');
    const resourceSection = projectGrid.querySelector('#discoveryResourceSection');
    const projectResults = projectGrid.querySelector('#discoveryProjectResults');
    const resourceResults = projectGrid.querySelector('#discoveryResourceResults');
    const projectCountNode = projectGrid.querySelector('#discoveryProjectCount');
    const resourceCountNode = projectGrid.querySelector('#discoveryResourceCount');
    if (!projectResults || !resourceResults) return;
    projectResults.innerHTML = projectRows.map((project) => projectCard(projects.find((item) => item.id === project.id) || project)).join('') || '<div class="item-empty document-empty-state">No matching projects.</div>';
    resourceResults.innerHTML = resourceRows.map(discoveryResourceCard).join('') || '<div class="item-empty document-empty-state">No matching saved resources.</div>';
    if (projectSection) projectSection.hidden = discoveryType !== 'all' && discoveryType !== 'projects';
    if (resourceSection) resourceSection.hidden = discoveryType === 'projects';
    if (projectCountNode) projectCountNode.textContent = String(projectRows.length);
    if (resourceCountNode) resourceCountNode.textContent = String(resourceRows.length);
    const total = projectRows.length + resourceRows.length;
    if (status) status.textContent = mode === 'favorites'
      ? `${total} favorite item${total === 1 ? '' : 's'} · projects and resources`
      : `${total} result${total === 1 ? '' : 's'} for “${searchText}”`;
    projectCount.textContent = `${total} ${mode === 'favorites' ? 'favorites' : 'results'}`;
  } catch (error) {
    if (requestId !== discoveryRequestSequence) return;
    if (status) status.textContent = error.message || 'Search is temporarily unavailable.';
    projectCount.textContent = 'Unavailable';
  }
}

async function openDiscoveryResource(button) {
  const projectId = button.dataset.discoveryProject;
  const resourceId = button.dataset.discoveryOpen;
  const category = button.dataset.discoveryType;
  const project = projects.find((item) => item.id === projectId);
  if (!project || !resourceId) { showToast('This saved resource is no longer available.'); return; }
  await openProjectWorkspace(project);
  await showProjectCategory(project, category);
  const selectorByType = {
    documents: 'document', images: 'image', links: 'link', chats: 'chat', archives: 'archive', notes: 'note'
  };
  const selector = selectorByType[category];
  const preview = selector ? modalRoot.querySelector(`[data-${selector}-preview="${resourceId}"]`) : null;
  if (preview) preview.click();
  else showToast('The resource is not available in its project library.');
}

async function updateResourceFavorite(button) {
  const resourceId = button.dataset.resourceFavorite;
  if (!resourceId) return;
  const wasFavorite = button.dataset.resourceFavoriteState === 'true';
  button.disabled = true;
  try {
    const result = await sendMutation(`/api/resources/${encodeURIComponent(resourceId)}/favorite`, 'PATCH', { isFavorite: !wasFavorite });
    const isFavorite = result.isFavorite === true;
    document.querySelectorAll(`[data-resource-favorite="${resourceId}"]`).forEach((control) => {
      control.dataset.resourceFavoriteState = String(isFavorite);
      control.classList.toggle('is-favorite', isFavorite);
      control.setAttribute('aria-pressed', String(isFavorite));
      control.title = isFavorite ? 'Remove from favorites' : 'Add to favorites';
      const label = control.querySelector('span');
      if (label) label.textContent = isFavorite ? 'Saved' : 'Favorite';
      control.disabled = false;
    });
    showToast(isFavorite ? 'Added to favorites.' : 'Removed from favorites.');
    if (currentView === 'favorites' && !isFavorite) loadDiscoveryItems('favorites');
    else if (currentView === 'search') loadDiscoveryItems('search');
  } catch (error) {
    button.disabled = false;
    showToast(error.message || 'Favorite status could not be updated.');
  }
}

function setView(view) {
  currentView = view;
  searchText = '';
  if (searchInput) searchInput.value = '';
  discoveryType = 'all';
  discoverySort = 'recent';
  closeProjectMenus();
  render();
  if (view === 'settings') void refreshSettingsData();
}

projectGrid.addEventListener('click', handleGridClick);
projectGrid.addEventListener('keydown', handleGridKeydown);
document.querySelector('#retryProjects')?.addEventListener('click', loadProjects);
document.querySelector('#newProjectTop')?.addEventListener('click', () => openProjectForm('create'));
document.querySelector('#quickCapture')?.addEventListener('click', () => showToast('Quick capture will be connected in the resource-management phases.'));
document.querySelector('#quickFavorites')?.addEventListener('click', () => setView('favorites'));
document.querySelector('#captureNav')?.addEventListener('click', () => showToast('Quick capture will be connected in the resource-management phases.'));
document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
projectGrid.addEventListener('click', handleSettingsClick);
projectGrid.addEventListener('change', handleSettingsChange);
projectGrid.addEventListener('submit', handleSettingsSubmit);
searchInput?.addEventListener('input', (event) => {
  searchText = event.target.value.trim();
  currentView = searchText ? 'search' : 'projects';
  discoveryType = 'all';
  render();
});
logoutButton?.addEventListener('click', lockWorkspace);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalRoot.firstElementChild) closeModal();
});
document.addEventListener('click', async (event) => {
  const favoriteButton = event.target.closest('[data-resource-favorite]');
  if (favoriteButton) {
    event.preventDefault();
    event.stopPropagation();
    await updateResourceFavorite(favoriteButton);
    return;
  }
  if (!event.target.closest('.project-library-card')) closeProjectMenus();
});

void initializeDashboard();


/* ==================== PHASE 13: ARCHIVES ==================== */
function projectArchivesUrl(project) {
  return `/api/projects/${encodeURIComponent(project.id)}/archives`;
}

async function fetchProjectArchives(project) {
  const response = await fetch(`${projectArchivesUrl(project)}?folderId=all`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

function uploadRawArchive(url, file, csrfToken, progressCallback) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', url, true);
    request.withCredentials = true;
    request.setRequestHeader('Content-Type', 'application/octet-stream');
    request.setRequestHeader('X-CSRF-Token', csrfToken);
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) progressCallback(Math.round((event.loaded / event.total) * 100));
    });
    request.addEventListener('load', () => {
      let body;
      try { body = JSON.parse(request.responseText); } catch { body = null; }
      if (request.status === 401) {
        window.location.replace('/login');
        reject(new Error('Your workspace session has expired.'));
        return;
      }
      if (request.status < 200 || request.status >= 300 || body?.success !== true) {
        reject(new Error(body?.error?.message || 'The ZIP archive could not be uploaded.'));
        return;
      }
      resolve(body.data || {});
    });
    request.addEventListener('error', () => reject(new Error('The upload connection was interrupted.')));
    request.addEventListener('abort', () => reject(new Error('The upload was cancelled.')));
    request.send(file);
  });
}

async function showArchivesCategory(project, type, view, home) {
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">${svgIcon('arrowLeft', 'category-back-icon')} ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="background:${type.soft};color:${type.tone}">${svgIcon('archive', 'archive-category-icon')}</span><div><h3>Archives</h3><p>ZIP archives and packaged project assets stored privately.</p></div></div><div><button class="btn dark small" type="button" data-upload-archive>${svgIcon('plus', 'archive-action-icon')} Upload ZIP</button></div></div>
    <div class="document-list-status">Loading your archivesÃ¢â‚¬Â¦</div><div class="item-list document-list" id="archiveList"></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => {
    view.classList.remove('active'); home.style.display = ''; view.innerHTML = '';
  });
  view.querySelector('[data-upload-archive]').addEventListener('click', () => openArchiveUpload(project));

  try {
    const data = await fetchProjectArchives(project);
    const archives = Array.isArray(data.archives) ? data.archives : [];
    const status = view.querySelector('.document-list-status');
    const list = view.querySelector('#archiveList');
    if (!status || !list) return;
    const total = data.totalArchives ?? archives.length;
    status.textContent = `${total} saved archive${total === 1 ? '' : 's'}`;
    list.classList.add('document-card-grid');
    list.innerHTML = archives.length ? archives.map((archive) => {
      const baseUrl = `${projectArchivesUrl(project)}/${encodeURIComponent(archive.id)}`;
      const folderLabel = archive.folderPath || 'Project root';
      const description = archive.description || 'No description added yet.';
      return `<article class="document-library-card archive-library-card">
        <button class="document-card-preview" type="button" data-archive-preview="${escapeHtml(archive.id)}" aria-label="View archive ${escapeHtml(archive.title)}">
          <span class="document-card-cover archive-card-cover">
            <span class="archive-cover-icon">${svgIcon('archive', 'archive-cover-symbol')}</span>
            <span class="document-cover-side"><span class="document-cover-label">PROJECT ARCHIVE</span><span class="document-cover-hint">View archive details ${svgIcon('arrowRight', 'archive-preview-arrow')}</span></span>
            <span class="document-cover-size">ZIP Ã‚Â· ${formatDocumentSize(archive.fileSize)}</span>
          </span>
          <span class="document-card-copy">
            <span class="document-card-title">${escapeHtml(archive.title)}</span>
            <span class="document-card-description">${escapeHtml(description)}</span>
            <span class="document-card-filename"><span class="document-filename-label">FILE</span>${escapeHtml(archive.fileName)}</span>
            <span class="document-card-location">${svgIcon('folder', 'archive-folder-icon')} ${escapeHtml(folderLabel)}</span>
          </span>
        </button>
        <div class="document-card-actions">
          ${resourceFavoriteButton(archive)}<a class="document-card-download archive-card-download" href="${baseUrl}/download" download>${svgIcon('download', 'archive-action-icon')} Download</a>
          <button class="document-card-delete" type="button" data-archive-delete="${escapeHtml(archive.id)}">${svgIcon('trash', 'archive-action-icon')} <span>Delete</span></button>
        </div>
      </article>`;
    }).join('') : '<div class="item-empty document-empty-state"><strong>No archives yet</strong>Upload a ZIP file to keep packaged source code, exports and project assets with this project.</div>';

    list.querySelectorAll('[data-archive-preview]').forEach((button) => button.addEventListener('click', () => {
      const archive = archives.find((item) => item.id === button.dataset.archivePreview);
      if (archive) openArchivePreview(project, archive);
    }));
    list.querySelectorAll('[data-archive-delete]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      const archive = archives.find((item) => item.id === button.dataset.archiveDelete);
      if (archive) openArchiveDelete(project, archive);
    }));
  } catch (error) {
    const list = view.querySelector('#archiveList');
    const status = view.querySelector('.document-list-status');
    if (status) status.textContent = 'Archives unavailable';
    if (list) list.innerHTML = `<div class="item-empty"><strong>Archives could not be loaded.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

async function openArchiveUpload(project) {
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const folderOptions = (tree.folders || []).map((folder) =>
    `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`
  ).join('');

  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="archiveUploadTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬ARCHIVES</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="archiveUploadTitle" style="margin-top:18px">Upload a ZIP archive</div><div class="modal-project-desc">Keep a packaged project, source bundle or export in your private archive library.</div></header>
      <div class="modal-body"><form class="form-grid" id="archiveUploadForm">
        <div class="field"><label for="archiveFile">ZIP ARCHIVE</label><input id="archiveFile" name="file" type="file" accept=".zip,application/zip" required><small class="document-field-hint">ZIP only Ã‚Â· maximum 4 MB Ã‚Â· archive contents are stored, never extracted</small></div>
        <div class="field"><label for="archiveTitle">ARCHIVE TITLE</label><input id="archiveTitle" name="title" maxlength="200" required placeholder="e.g. Project source backup"></div>
        <div class="field"><label for="archiveDescription">DESCRIPTION (OPTIONAL)</label><textarea id="archiveDescription" name="description" maxlength="2000" placeholder="What does this archive contain?"></textarea></div>
        <div class="field"><label for="archiveFolder">SAVE INSIDE</label><select id="archiveFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="document-upload-progress" id="archiveUploadProgress" hidden><div class="document-progress-track"><span id="archiveProgressBar"></span></div><span id="archiveProgressText">Preparing uploadÃ¢â‚¬Â¦</span></div>
        <div class="form-error" id="archiveUploadError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Upload ZIP</button></div>
      </form></div>
    </section></div>`, '#archiveFile');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#archiveUploadForm');
  const fileInput = form.elements.file;
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (file && !form.elements.title.value.trim()) {
      form.elements.title.value = file.name.replace(/\.zip$/i, '').trim();
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const file = fileInput.files?.[0];
    const error = modalRoot.querySelector('#archiveUploadError');
    const submit = form.querySelector('[type="submit"]');
    const progress = modalRoot.querySelector('#archiveUploadProgress');
    const progressBar = modalRoot.querySelector('#archiveProgressBar');
    const progressText = modalRoot.querySelector('#archiveProgressText');
    error.hidden = true;

    if (!file) { error.textContent = 'Choose a ZIP archive.'; error.hidden = false; return; }
    if (!/\.zip$/i.test(file.name)) {
      error.textContent = 'Only ZIP archives are supported.'; error.hidden = false; return;
    }
    if (file.size <= 0) { error.textContent = 'Choose a non-empty ZIP archive.'; error.hidden = false; return; }
    if (file.size > 4 * 1024 * 1024) {
      error.textContent = 'ZIP archives must be 4 MB or smaller.'; error.hidden = false; return;
    }
    if (!form.elements.title.value.trim()) {
      error.textContent = 'Enter an archive title.'; error.hidden = false; return;
    }

    submit.disabled = true; submit.textContent = 'UploadingÃ¢â‚¬Â¦'; fileInput.disabled = true; progress.hidden = false;
    try {
      const params = new URLSearchParams({
        filename: file.name,
        title: form.elements.title.value.trim(),
        description: form.elements.description.value.trim(),
        folderId: form.elements.folderId.value || 'root'
      });
      const csrfToken = await getCsrfToken();
      await uploadRawArchive(`${projectArchivesUrl(project)}?${params.toString()}`, file, csrfToken, (percentage) => {
        progressBar.style.width = `${percentage}%`;
        progressText.textContent = `Uploading Ã‚Â· ${percentage}%`;
      });
      progressBar.style.width = '100%'; progressText.textContent = 'Archive saved';
      closeModal(); showToast('ZIP archive uploaded successfully.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'archives');
    } catch (uploadError) {
      error.textContent = uploadError.message || 'The ZIP archive could not be uploaded.';
      error.hidden = false; submit.disabled = false; submit.textContent = 'Upload ZIP'; fileInput.disabled = false;
      progressText.textContent = 'Upload failed';
    }
  });
}

function openArchivePreview(project, archive) {
  const downloadUrl = `${projectArchivesUrl(project)}/${encodeURIComponent(archive.id)}/download`;
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal archive-preview-modal" role="dialog" aria-modal="true" aria-labelledby="archivePreviewTitle">
        <header class="modal-hero document-preview-hero">
          <div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())}Ã£â‚¬â‚¬/Ã£â‚¬â‚¬ARCHIVESÃ£â‚¬â‚¬/Ã£â‚¬â‚¬DETAILS</div><button class="close-btn" type="button" data-modal-close aria-label="Close details">${svgIcon('x', 'close-icon')}</button></div>
          <div class="document-preview-heading"><div><div class="modal-project-name" id="archivePreviewTitle">${escapeHtml(archive.title)}</div><div class="modal-project-desc">${escapeHtml(archive.fileName)} Ã‚Â· ${formatDocumentSize(archive.fileSize)}</div></div><span class="document-preview-type">ZIP</span></div>
          <div class="document-preview-toolbar"><a class="btn dark small" href="${downloadUrl}" download>${svgIcon('download', 'archive-action-icon')} Download original</a><button class="btn light small" id="editPreviewArchive" type="button">Edit details</button><button class="btn light small document-preview-delete" id="deletePreviewArchive" type="button">Delete</button></div>
        </header>
        <div class="modal-body archive-preview-body">
          <div class="archive-detail-panel">
            <span class="link-preview-label">DESCRIPTION</span><p class="link-preview-description">${escapeHtml(archive.description || 'No description added yet.')}</p>
            <span class="link-preview-label">ORIGINAL FILE</span><p class="link-preview-description">${escapeHtml(archive.fileName)}</p>
            <span class="link-preview-label">FILE SIZE</span><p class="link-preview-description">${formatDocumentSize(archive.fileSize)}</p>
            <span class="link-preview-label">FOLDER</span><p class="link-preview-description">${escapeHtml(archive.folderPath || 'Project root')}</p>
            <span class="link-preview-label">SHA-256 CHECKSUM</span><p class="archive-checksum">${escapeHtml(archive.checksum || 'Not available')}</p>
          </div>
          <p class="document-preview-note">Private archive details Ã‚Â· ZIP contents are not extracted or executed by Project Vault.</p>
        </div>
      </section>
    </div>`, '[data-modal-close]');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#editPreviewArchive').addEventListener('click', () => openArchiveEdit(project, archive));
  modalRoot.querySelector('#deletePreviewArchive').addEventListener('click', () => openArchiveDelete(project, archive));
}

async function openArchiveEdit(project, archive) {
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const folderOptions = (tree.folders || []).map((folder) =>
    `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`
  ).join('');

  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="archiveEditTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">ARCHIVE DETAILS</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="archiveEditTitle" style="margin-top:18px">Edit archive</div><div class="modal-project-desc">${escapeHtml(archive.fileName)}</div></header>
      <div class="modal-body"><form id="archiveEditForm" class="form-grid">
        <div class="field"><label for="archiveEditName">TITLE</label><input id="archiveEditName" name="title" maxlength="200" required value="${escapeHtml(archive.title)}"></div>
        <div class="field"><label for="archiveEditDescription">DESCRIPTION</label><textarea id="archiveEditDescription" name="description" maxlength="2000">${escapeHtml(archive.description || '')}</textarea></div>
        <div class="field"><label for="archiveEditFolder">SAVE INSIDE</label><select id="archiveEditFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="form-error" id="archiveEditError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Save changes</button></div>
      </form></div>
    </section></div>`, '#archiveEditName');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#archiveEditForm');
  if (archive.folderId) form.elements.folderId.value = archive.folderId;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const error = modalRoot.querySelector('#archiveEditError');
    submit.disabled = true; submit.textContent = 'SavingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      await sendMutation(`${projectArchivesUrl(project)}/${encodeURIComponent(archive.id)}`, 'PATCH', {
        title: form.elements.title.value,
        description: form.elements.description.value,
        folderId: form.elements.folderId.value || 'root'
      });
      closeModal(); showToast('Archive details updated.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'archives');
    } catch (saveError) {
      error.textContent = saveError.message || 'Archive details could not be saved.';
      error.hidden = false; submit.disabled = false; submit.textContent = 'Save changes';
    }
  });
}

function openArchiveDelete(project, archive) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="archiveDeleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE ARCHIVE</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="archiveDeleteTitle" style="margin-top:18px">Move this archive out?</div><div class="modal-project-desc">${escapeHtml(archive.title)}</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. The private original ZIP file is retained for future recovery.</p><div class="form-error" id="archiveDeleteError" role="alert" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmArchiveDelete" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmArchiveDelete');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmArchiveDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const error = modalRoot.querySelector('#archiveDeleteError');
    button.disabled = true; button.textContent = 'RemovingÃ¢â‚¬Â¦'; error.hidden = true;
    try {
      await sendMutation(`${projectArchivesUrl(project)}/${encodeURIComponent(archive.id)}`, 'DELETE');
      closeModal(); showToast('Archive moved to deleted items.');
      await loadProjects();
      const latestProject = projects.find((item) => item.id === project.id) || project;
      await openProjectWorkspace(latestProject);
      await showProjectCategory(latestProject, 'archives');
    } catch (deleteError) {
      error.textContent = deleteError.message || 'The ZIP archive could not be removed.';
      error.hidden = false; button.disabled = false; button.textContent = 'Move to deleted';
    }
  });
}

// PHASE 14: NOTES
function projectNotesUrl(project) {
  return `/api/projects/${encodeURIComponent(project.id)}/notes`;
}

async function fetchProjectNotes(project) {
  const response = await fetch(`${projectNotesUrl(project)}?folderId=all`, {
    credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
  });
  return readJson(response);
}

async function showNotesCategory(project, type, view, home) {
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">${svgIcon('arrowLeft', 'category-back-icon')} ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="background:${type.soft};color:${type.tone}">${svgIcon('stickyNote', 'note-category-icon')}</span><div><h3>Notes</h3><p>Ideas, decisions, meeting notes and project context.</p></div></div><div><button class="btn dark small" type="button" data-create-note>${svgIcon('plus', 'note-action-icon')} New note</button></div></div>
    <div class="document-list-status">Loading your notes...</div><div class="item-list document-list" id="noteList"></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => {
    view.classList.remove('active'); home.style.display = ''; view.innerHTML = '';
  });
  view.querySelector('[data-create-note]').addEventListener('click', () => openNoteForm(project));

  try {
    const data = await fetchProjectNotes(project);
    const notes = Array.isArray(data.notes) ? data.notes : [];
    const status = view.querySelector('.document-list-status');
    const list = view.querySelector('#noteList');
    if (!status || !list) return;
    const total = data.totalNotes ?? notes.length;
    status.textContent = `${total} saved note${total === 1 ? '' : 's'}`;
    list.classList.add('document-card-grid');
    list.innerHTML = notes.length ? notes.map((note) => {
      const baseUrl = `${projectNotesUrl(project)}/${encodeURIComponent(note.id)}`;
      const folderLabel = note.folderPath || 'Project root';
      const description = note.description || (note.contentPreview ? note.contentPreview : 'No description added yet.');
      const formatLabel = note.contentFormat === 'PLAIN_TEXT' ? 'PLAIN TEXT' : 'MARKDOWN';
      const updated = note.updatedAt ? formatLastActivity(note.updatedAt) : 'Recently added';
      return `<article class="document-library-card note-library-card">
        <button class="document-card-preview" type="button" data-note-preview="${escapeHtml(note.id)}" aria-label="Open note ${escapeHtml(note.title)}">
          <span class="document-card-cover note-card-cover">
            <span class="note-cover-paper"><span class="note-cover-symbol">${svgIcon('stickyNote', 'note-cover-icon')}</span><i></i><i></i><i></i></span>
            <span class="document-cover-side"><span class="document-cover-label">PROJECT NOTE</span><span class="document-cover-hint">Read note details ${svgIcon('arrowRight', 'note-preview-arrow')}</span></span>
            <span class="document-cover-size">${formatLabel}</span>
          </span>
          <span class="document-card-copy">
            <span class="document-card-title">${escapeHtml(note.title)}</span>
            <span class="document-card-description">${escapeHtml(description)}</span>
            <span class="document-card-filename"><span class="document-filename-label">CONTENT</span>${Number(note.contentLength || 0).toLocaleString()} characters</span>
            <span class="document-card-location">${svgIcon('folder', 'note-folder-icon')} ${escapeHtml(folderLabel)} Â· ${escapeHtml(updated)}</span>
          </span>
        </button>
        <div class="document-card-actions">
          ${resourceFavoriteButton(note)}<a class="document-card-download note-card-export" href="${baseUrl}/export" download>${svgIcon('download', 'note-action-icon')} Export</a>
          <button class="document-card-delete" type="button" data-note-delete="${escapeHtml(note.id)}">${svgIcon('trash', 'note-action-icon')} <span>Delete</span></button>
        </div>
      </article>`;
    }).join('') : '<div class="item-empty document-empty-state"><strong>No notes yet</strong>Create a note to keep project decisions, ideas and useful context alongside your other resources.</div>';

    list.querySelectorAll('[data-note-preview]').forEach((button) => button.addEventListener('click', () => {
      const note = notes.find((item) => item.id === button.dataset.notePreview);
      if (note) openNotePreview(project, note);
    }));
    list.querySelectorAll('[data-note-delete]').forEach((button) => button.addEventListener('click', (event) => {
      event.stopPropagation();
      const note = notes.find((item) => item.id === button.dataset.noteDelete);
      if (note) openNoteDelete(project, note);
    }));
  } catch (error) {
    const list = view.querySelector('#noteList');
    const status = view.querySelector('.document-list-status');
    if (status) status.textContent = 'Notes unavailable';
    if (list) list.innerHTML = `<div class="item-empty"><strong>Notes could not be loaded.</strong>${escapeHtml(error.message || 'Please try again.')}</div>`;
  }
}

async function refreshNotesWorkspace(project) {
  await loadProjects();
  const latestProject = projects.find((item) => item.id === project.id) || project;
  await openProjectWorkspace(latestProject);
  await showProjectCategory(latestProject, 'notes');
}

async function openNoteForm(project, note = null) {
  let tree = { folders: [] };
  try { tree = await fetchFolders(project, null, 'tree'); }
  catch (error) { showToast(error.message || 'Folder locations could not be loaded.'); return; }
  const editing = Boolean(note);
  const folderOptions = (tree.folders || []).map((folder) =>
    `<option value="${escapeHtml(folder.id)}">${escapeHtml(folder.path || folder.name)}</option>`
  ).join('');
  const content = note?.content ?? '';

  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal note-form-modal" role="dialog" aria-modal="true" aria-labelledby="noteFormTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())} / NOTES</div><button class="close-btn" type="button" data-modal-close aria-label="Close">${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="noteFormTitle" style="margin-top:18px">${editing ? 'Edit note' : 'Create a note'}</div><div class="modal-project-desc">Write down ideas, decisions and useful context for this project.</div></header>
      <div class="modal-body"><form class="form-grid" id="noteForm">
        <div class="field"><label for="noteTitle">NOTE TITLE</label><input id="noteTitle" name="title" maxlength="200" required placeholder="e.g. API design decisions" value="${escapeHtml(note?.title || '')}"></div>
        <div class="field"><label for="noteDescription">DESCRIPTION (OPTIONAL)</label><textarea id="noteDescription" name="description" maxlength="2000" rows="2" placeholder="A short summary of this note">${escapeHtml(note?.description || '')}</textarea></div>
        <div class="note-editor-meta"><div class="field"><label for="noteFormat">CONTENT FORMAT</label><select id="noteFormat" name="contentFormat"><option value="MARKDOWN">Markdown</option><option value="PLAIN_TEXT">Plain text</option></select></div><div class="note-limit-hint">Up to 50,000 characters</div></div>
        <div class="field"><label for="noteContent">NOTE CONTENT</label><textarea id="noteContent" name="content" maxlength="50000" rows="13" placeholder="Start writing your note...">${escapeHtml(content)}</textarea><small class="document-field-hint">Your note is stored as text. Project Vault does not execute embedded HTML or scripts.</small></div>
        <div class="field"><label for="noteFolder">SAVE INSIDE</label><select id="noteFolder" name="folderId"><option value="root">Project root</option>${folderOptions}</select></div>
        <div class="form-error" id="noteFormError" role="alert" hidden></div>
        <div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">${editing ? 'Save changes' : 'Create note'}</button></div>
      </form></div>
    </section></div>`, '#noteTitle');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  const form = modalRoot.querySelector('#noteForm');
  form.elements.contentFormat.value = note?.contentFormat || 'MARKDOWN';
  form.elements.folderId.value = note?.folderId || 'root';
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type="submit"]');
    const error = form.querySelector('#noteFormError');
    submit.disabled = true; submit.textContent = editing ? 'Saving...' : 'Creating...'; error.hidden = true;
    const payload = {
      title: form.elements.title.value,
      description: form.elements.description.value,
      content: form.elements.content.value,
      contentFormat: form.elements.contentFormat.value,
      folderId: form.elements.folderId.value
    };
    const endpoint = editing ? `${projectNotesUrl(project)}/${encodeURIComponent(note.id)}` : projectNotesUrl(project);
    try {
      await sendMutation(endpoint, editing ? 'PATCH' : 'POST', payload);
      closeModal(); showToast(editing ? 'Note updated.' : 'Note created.');
      await refreshNotesWorkspace(project);
    } catch (saveError) {
      error.textContent = saveError.message || 'The note could not be saved.';
      error.hidden = false; submit.disabled = false; submit.textContent = editing ? 'Save changes' : 'Create note';
    }
  });
}

async function openNotePreview(project, note) {
  let detail;
  try {
    const response = await fetch(`${projectNotesUrl(project)}/${encodeURIComponent(note.id)}`, {
      credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
    });
    detail = await readJson(response);
  } catch (error) { showToast(error.message || 'The note could not be opened.'); return; }
  const currentNote = detail.note;
  if (!currentNote) { showToast('This note is no longer available.'); return; }
  const exportUrl = `${projectNotesUrl(project)}/${encodeURIComponent(currentNote.id)}/export`;
  const formatLabel = currentNote.contentFormat === 'PLAIN_TEXT' ? 'PLAIN TEXT' : 'MARKDOWN';
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal note-preview-modal" role="dialog" aria-modal="true" aria-labelledby="notePreviewTitle">
      <header class="modal-hero document-preview-hero"><div class="modal-topline"><div class="breadcrumb">${escapeHtml(project.name.toUpperCase())} / NOTES / DETAILS</div><button class="close-btn" type="button" data-modal-close aria-label="Close details">${svgIcon('x', 'close-icon')}</button></div>
        <div class="document-preview-heading"><div><div class="modal-project-name" id="notePreviewTitle">${escapeHtml(currentNote.title)}</div><div class="modal-project-desc">${escapeHtml(currentNote.description || 'No description added yet.')}</div></div><span class="document-preview-type">${formatLabel}</span></div>
        <div class="document-preview-toolbar"><a class="btn dark small" href="${exportUrl}" download>${svgIcon('download', 'note-action-icon')} Export note</a><button class="btn light small" id="editPreviewNote" type="button">Edit note</button><button class="btn light small document-preview-delete" id="deletePreviewNote" type="button">Delete</button></div>
      </header>
      <div class="modal-body note-preview-body"><div class="note-preview-meta"><span>${escapeHtml(currentNote.folderPath || 'Project root')}</span><span>${Number(currentNote.contentLength || 0).toLocaleString()} characters</span></div><pre class="note-preview-content">${escapeHtml(currentNote.content || '')}</pre><p class="document-preview-note">Note content is displayed as text for safety. Export preserves the selected Markdown or plain-text format.</p></div>
    </section></div>`, '[data-modal-close]');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#editPreviewNote').addEventListener('click', () => openNoteForm(project, currentNote));
  modalRoot.querySelector('#deletePreviewNote').addEventListener('click', () => openNoteDelete(project, currentNote));
}

function openNoteDelete(project, note) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="noteDeleteTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE NOTE</div><button class="close-btn" type="button" data-modal-close>${svgIcon('x', 'close-icon')}</button></div><div class="modal-project-name" id="noteDeleteTitle" style="margin-top:18px">Move this note out?</div><div class="modal-project-desc">${escapeHtml(note.title)}</div></header>
      <div class="modal-body"><p class="item-empty">This is a soft delete. The note content is retained with its deleted resource record.</p><div class="form-error" id="noteDeleteError" role="alert" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmNoteDelete" type="button">Move to deleted</button></div></div>
    </section></div>`, '#confirmNoteDelete');
  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmNoteDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget;
    const error = modalRoot.querySelector('#noteDeleteError');
    button.disabled = true; button.textContent = 'Removing...'; error.hidden = true;
    try {
      await sendMutation(`${projectNotesUrl(project)}/${encodeURIComponent(note.id)}`, 'DELETE');
      closeModal(); showToast('Note moved to deleted items.');
      await refreshNotesWorkspace(project);
    } catch (deleteError) {
      error.textContent = deleteError.message || 'The note could not be removed.';
      error.hidden = false; button.disabled = false; button.textContent = 'Move to deleted';
    }
  });
}
