const projectGrid = document.querySelector('#project-grid');
const projectsTotal = document.querySelector('#projects-total');
const projectSectionMeta = document.querySelector('#project-section-meta');
const dashboardError = document.querySelector('#dashboard-error');
const retryButton = document.querySelector('#retry-projects');
const logoutButton = document.querySelector('#logout-button');
const toastRegion = document.querySelector('#toast-region');

const ICONS = Object.freeze({
  folder: '▱', code: '⌘', brain: '◎', globe: '◉', briefcase: '▣', palette: '◈',
  book: '▤', chart: '▥', camera: '▧', database: '▦', star: '✧', layers: '◇'
});
const FALLBACK_COLORS = ['#91A7B4', '#B29CBF', '#D0A982', '#8EAD9C', '#A6A0C6', '#C58F91'];

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function safeColor(value, index) {
  return /^#(?:[0-9a-f]{3}){1,2}$/i.test(String(value || ''))
    ? value
    : FALLBACK_COLORS[index % FALLBACK_COLORS.length];
}

function showToast(message) {
  if (!toastRegion) return;
  const toast = document.createElement('div');
  toast.className = 'pv-toast';
  toast.textContent = message;
  toastRegion.append(toast);
  window.setTimeout(() => toast.remove(), 3600);
}

function projectCard(project, index) {
  const number = Number.isInteger(project.projectNumber) && project.projectNumber > 0
    ? project.projectNumber
    : index + 1;
  const color = safeColor(project.color, index);
  const icon = ICONS[project.icon] || ICONS.folder;
  const name = escapeHtml(project.name || 'Untitled project');
  const description = escapeHtml(project.description || 'A space for the work, ideas and resources in this project.');
  const folders = Number.isFinite(project.folderCount) ? project.folderCount : 0;
  const resources = Number.isFinite(project.resourceCount) ? project.resourceCount : 0;

  return `
    <article class="project-card" style="--project-accent:${color}">
      <div class="project-card-copy">
        <span class="project-card-icon" aria-hidden="true">${icon}</span>
        <span class="project-card-kicker">PROJECT ${String(number).padStart(2, '0')}</span>
        <h3 title="${name}">${name}</h3>
        <p class="project-card-description">${description}</p>
        <div class="project-card-counts">
          <span><strong>${resources}</strong> resources</span>
          <span><strong>${folders}</strong> folders</span>
        </div>
      </div>
      <span class="project-card-number" aria-hidden="true">${String(number).padStart(2, '0')}</span>
    </article>`;
}

function addProjectCard() {
  return `
    <button class="add-project-card" type="button" data-create-project>
      <span class="add-project-plus" aria-hidden="true">+</span>
      <strong>Create a project</strong>
      <small>Make space for something new</small>
    </button>`;
}

function renderProjects(projects) {
  const total = projects.length;
  projectsTotal.textContent = String(total).padStart(2, '0');
  projectSectionMeta.textContent = total === 1 ? '1 saved project' : `${total} saved projects`;

  const cards = projects.map(projectCard).join('');
  const emptyState = total === 0 ? `
    <section class="empty-state">
      <span class="empty-state-mark" aria-hidden="true">✧</span>
      <h3>Your first project is waiting.</h3>
      <p>When you create a project, it will live here with its folders, documents, links, notes and other resources.</p>
    </section>` : '';

  projectGrid.innerHTML = `${cards}${emptyState}${addProjectCard()}`;
  projectGrid.setAttribute('aria-busy', 'false');
  projectGrid.querySelector('[data-create-project]')?.addEventListener('click', () => {
    showToast('Project creation is the next step — it arrives in Phase 6.');
  });
}

function renderLoadError() {
  projectGrid.innerHTML = '';
  projectGrid.setAttribute('aria-busy', 'false');
  projectsTotal.textContent = '—';
  projectSectionMeta.textContent = 'Collection unavailable';
  dashboardError.hidden = false;
}

async function loadProjects() {
  dashboardError.hidden = true;
  projectGrid.setAttribute('aria-busy', 'true');
  projectGrid.innerHTML = '<div class="project-skeleton" aria-hidden="true"></div><div class="project-skeleton" aria-hidden="true"></div><div class="project-skeleton" aria-hidden="true"></div>';

  try {
    const response = await fetch('/api/projects', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    if (response.status === 401) {
      window.location.replace('/login');
      return;
    }
    const body = await response.json().catch(() => null);
    if (!response.ok || body?.success !== true || !Array.isArray(body?.data?.projects)) {
      throw new Error('Project collection request failed.');
    }
    renderProjects(body.data.projects);
  } catch {
    renderLoadError();
  }
}

async function getCsrfToken() {
  const response = await fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });
  const body = await response.json();
  if (!response.ok || !body?.data?.csrfToken) throw new Error('Could not start a secure request.');
  return body.data.csrfToken;
}

async function lockWorkspace() {
  if (!logoutButton) return;
  logoutButton.disabled = true;
  logoutButton.dataset.label = logoutButton.textContent;
  logoutButton.textContent = 'Locking…';
  try {
    const csrfToken = await getCsrfToken();
    const response = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
        Accept: 'application/json'
      },
      body: '{}'
    });
    if (!response.ok) throw new Error('Logout could not be completed.');
    window.location.replace('/login');
  } catch (error) {
    logoutButton.disabled = false;
    logoutButton.textContent = logoutButton.dataset.label || 'Lock workspace ↗';
    showToast(error.message || 'Unable to lock the workspace.');
  }
}

retryButton?.addEventListener('click', loadProjects);
logoutButton?.addEventListener('click', lockWorkspace);
loadProjects();
