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
const ICON_LABELS = Object.freeze({
  folder: 'Folder', code: 'Code', brain: 'AI / Brain', globe: 'Web / Globe',
  briefcase: 'Work', palette: 'Design', book: 'Learning', chart: 'Analytics',
  camera: 'Media', database: 'Database', star: 'Star', layers: 'Layers'
});
const PROJECT_COLORS = Object.freeze([
  '#91A7B4', '#B29CBF', '#D0A982', '#8EAD9C', '#A6A0C6', '#C58F91'
]);
const FALLBACK_COLORS = PROJECT_COLORS;

let projects = [];
let previousFocus = null;
const modalRoot = document.createElement('div');
modalRoot.id = 'pv-modal-root';
document.body.append(modalRoot);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

function safeColor(value, index) {
  return /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(value || ''))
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
  const projectId = escapeHtml(project.id);
  const folders = Number.isFinite(project.folderCount) ? project.folderCount : 0;
  const resources = Number.isFinite(project.resourceCount) ? project.resourceCount : 0;
  const favorite = project.isFavorite === true;

  return `
    <article class="project-card" style="--project-accent:${color}" data-project-id="${projectId}">
      <div class="project-card-actions" aria-label="Actions for ${name}">
        <button class="project-action-button ${favorite ? 'is-favorite' : ''}" type="button"
          data-project-action="favorite" data-project-id="${projectId}"
          aria-label="${favorite ? 'Remove' : 'Add'} ${name} ${favorite ? 'from' : 'to'} favorites"
          aria-pressed="${favorite}" title="${favorite ? 'Remove from favorites' : 'Add to favorites'}">${favorite ? '★' : '☆'}</button>
        <button class="project-action-button" type="button" data-project-action="edit"
          data-project-id="${projectId}" aria-label="Edit ${name}" title="Edit project">✎</button>
        <button class="project-action-button project-action-delete" type="button" data-project-action="delete"
          data-project-id="${projectId}" aria-label="Delete ${name}" title="Delete project">×</button>
      </div>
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

function renderProjects(nextProjects) {
  projects = Array.isArray(nextProjects) ? nextProjects : [];
  const total = projects.length;
  projectsTotal.textContent = String(total).padStart(2, '0');
  projectSectionMeta.textContent = total === 1 ? '1 saved project' : `${total} saved projects`;

  const cards = projects.map(projectCard).join('');
  const emptyState = total === 0 ? `
    <section class="empty-state">
      <span class="empty-state-mark" aria-hidden="true">✧</span>
      <h3>Your first project is waiting.</h3>
      <p>Create a project to give its folders, documents, links, notes and other resources a home.</p>
    </section>` : '';

  projectGrid.innerHTML = `${cards}${emptyState}${addProjectCard()}`;
  projectGrid.setAttribute('aria-busy', 'false');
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
      throw new Error(body?.error?.message || 'Project collection request failed.');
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
  if (response.status === 401) {
    window.location.replace('/login');
    throw new Error('Your workspace session has expired.');
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.data?.csrfToken) throw new Error('Could not start a secure request. Refresh and try again.');
  return body.data.csrfToken;
}

async function sendMutation(url, method, payload) {
  const csrfToken = await getCsrfToken();
  const response = await fetch(url, {
    method,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json'
    },
    body: payload === undefined ? undefined : JSON.stringify(payload)
  });

  if (response.status === 401) {
    window.location.replace('/login');
    throw new Error('Your workspace session has expired.');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true) {
    throw new Error(body?.error?.message || 'Project changes could not be saved. Please try again.');
  }
  return body.data;
}

function closeModal() {
  modalRoot.innerHTML = '';
  document.body.classList.remove('pv-modal-open');
  if (previousFocus instanceof HTMLElement) previousFocus.focus();
  previousFocus = null;
}

function mountModal(markup, focusSelector) {
  closeModal();
  previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  modalRoot.innerHTML = markup;
  document.body.classList.add('pv-modal-open');
  const focusTarget = modalRoot.querySelector(focusSelector || '[data-modal-close]');
  focusTarget?.focus();
}

function iconOptions(selected) {
  return Object.entries(ICON_LABELS).map(([key, label]) =>
    `<option value="${key}" ${selected === key ? 'selected' : ''}>${label}</option>`
  ).join('');
}

function colorOptions(selected) {
  return PROJECT_COLORS.map((color) => `
    <label class="pv-color-choice" title="${color}">
      <input type="radio" name="color" value="${color}" ${selected.toUpperCase() === color ? 'checked' : ''}>
      <span style="--choice-color:${color}" aria-hidden="true"></span>
      <span class="sr-only">${color}</span>
    </label>`).join('');
}

function openProjectForm(mode, project = null) {
  const editing = mode === 'edit';
  const title = editing ? 'Edit project' : 'Create a project';
  const name = escapeHtml(project?.name || '');
  const description = escapeHtml(project?.description || '');
  const icon = project?.icon || 'folder';
  const color = safeColor(project?.color || PROJECT_COLORS[0], 0).toUpperCase();

  mountModal(`
    <div class="pv-modal-backdrop" data-modal-backdrop>
      <section class="pv-modal pv-project-modal" role="dialog" aria-modal="true" aria-labelledby="pv-project-modal-title" tabindex="-1">
        <header class="pv-project-modal-header">
          <div>
            <p class="pv-modal-eyebrow">PROJECT VAULT</p>
            <h2 id="pv-project-modal-title">${title}</h2>
            <p class="pv-modal-subtitle">${editing ? 'Refine the details for this project.' : 'Give your next idea a place to grow.'}</p>
          </div>
          <button class="pv-modal-close" type="button" data-modal-close aria-label="Close dialog">×</button>
        </header>
        <form id="pv-project-form">
          <div class="pv-project-field">
            <label for="pv-project-name">Project name <span aria-hidden="true">*</span></label>
            <input class="pv-field" id="pv-project-name" name="name" type="text" maxlength="120" required
              autocomplete="off" placeholder="e.g. RUVIA AI LAB" value="${name}">
          </div>
          <div class="pv-project-field">
            <label for="pv-project-description">Description <span class="pv-optional-label">Optional</span></label>
            <textarea class="pv-field pv-project-textarea" id="pv-project-description" name="description" maxlength="1000"
              rows="3" placeholder="What is this project about?">${description}</textarea>
            <small class="pv-field-hint">Up to 1,000 characters.</small>
          </div>
          <div class="pv-project-form-row">
            <div class="pv-project-field">
              <label for="pv-project-icon">Project icon</label>
              <select class="pv-field" id="pv-project-icon" name="icon">${iconOptions(icon)}</select>
            </div>
            <div class="pv-project-field">
              <span class="pv-field-label">Accent color</span>
              <div class="pv-color-options" role="radiogroup" aria-label="Project accent color">${colorOptions(color)}</div>
            </div>
          </div>
          <p class="pv-project-form-error" id="pv-project-form-error" role="alert" hidden></p>
          <footer class="pv-project-form-actions">
            <button class="pv-button pv-button-quiet" type="button" data-modal-close>Cancel</button>
            <button class="pv-button pv-button-primary" type="submit">${editing ? 'Save changes' : 'Create project'}</button>
          </footer>
        </form>
      </section>
    </div>
  `, '#pv-project-name');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  const form = modalRoot.querySelector('#pv-project-form');
  const errorRegion = modalRoot.querySelector('#pv-project-form-error');
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeModal();
  });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const payload = {
      name: String(formData.get('name') || ''),
      description: String(formData.get('description') || ''),
      icon: String(formData.get('icon') || 'folder'),
      color: String(formData.get('color') || PROJECT_COLORS[0])
    };
    const submitButton = form.querySelector('[type="submit"]');
    submitButton.disabled = true;
    submitButton.textContent = editing ? 'Saving…' : 'Creating…';
    errorRegion.hidden = true;

    try {
      const url = editing ? `/api/projects/${encodeURIComponent(project.id)}` : '/api/projects';
      await sendMutation(url, editing ? 'PATCH' : 'POST', payload);
      closeModal();
      showToast(editing ? 'Project details updated.' : 'Project created successfully.');
      await loadProjects();
    } catch (error) {
      errorRegion.textContent = error.message || 'Could not save the project.';
      errorRegion.hidden = false;
      submitButton.disabled = false;
      submitButton.textContent = editing ? 'Save changes' : 'Create project';
    }
  });
}

function openDeleteConfirmation(project) {
  const name = escapeHtml(project.name);
  mountModal(`
    <div class="pv-modal-backdrop" data-modal-backdrop>
      <section class="pv-modal pv-project-modal pv-delete-modal" role="dialog" aria-modal="true" aria-labelledby="pv-delete-title" tabindex="-1">
        <header class="pv-project-modal-header">
          <div>
            <p class="pv-modal-eyebrow">REMOVE PROJECT</p>
            <h2 id="pv-delete-title">Move this project out?</h2>
            <p class="pv-modal-subtitle"><strong>${name}</strong> will disappear from your active dashboard.</p>
          </div>
          <button class="pv-modal-close" type="button" data-modal-close aria-label="Close dialog">×</button>
        </header>
        <p class="pv-delete-note">This is a soft delete. Project records and their resources are not permanently erased by this action.</p>
        <p class="pv-project-form-error" id="pv-delete-error" role="alert" hidden></p>
        <footer class="pv-project-form-actions">
          <button class="pv-button pv-button-quiet" type="button" data-modal-close>Cancel</button>
          <button class="pv-button pv-button-danger" id="pv-confirm-delete" type="button">Move to deleted</button>
        </footer>
      </section>
    </div>
  `, '#pv-confirm-delete');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  const errorRegion = modalRoot.querySelector('#pv-delete-error');
  const confirmButton = modalRoot.querySelector('#pv-confirm-delete');
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) closeModal();
  });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  confirmButton.addEventListener('click', async () => {
    confirmButton.disabled = true;
    confirmButton.textContent = 'Removing…';
    errorRegion.hidden = true;
    try {
      await sendMutation(`/api/projects/${encodeURIComponent(project.id)}`, 'DELETE');
      closeModal();
      showToast('Project moved out of the active workspace.');
      await loadProjects();
    } catch (error) {
      errorRegion.textContent = error.message || 'Project could not be removed.';
      errorRegion.hidden = false;
      confirmButton.disabled = false;
      confirmButton.textContent = 'Move to deleted';
    }
  });
}

async function handleProjectGridClick(event) {
  const createButton = event.target.closest('[data-create-project]');
  if (createButton) {
    openProjectForm('create');
    return;
  }

  const actionButton = event.target.closest('[data-project-action]');
  if (!actionButton) return;

  const project = projects.find((item) => item.id === actionButton.dataset.projectId);
  if (!project) return;

  const action = actionButton.dataset.projectAction;
  if (action === 'edit') {
    openProjectForm('edit', project);
    return;
  }
  if (action === 'delete') {
    openDeleteConfirmation(project);
    return;
  }
  if (action === 'favorite') {
    actionButton.disabled = true;
    try {
      await sendMutation(`/api/projects/${encodeURIComponent(project.id)}/favorite`, 'PATCH', {
        isFavorite: !project.isFavorite
      });
      showToast(project.isFavorite ? 'Removed from favorites.' : 'Added to favorites.');
      await loadProjects();
    } catch (error) {
      actionButton.disabled = false;
      showToast(error.message || 'Favorite status could not be updated.');
    }
  }
}

async function lockWorkspace() {
  if (!logoutButton) return;
  logoutButton.disabled = true;
  logoutButton.dataset.label = logoutButton.textContent;
  logoutButton.textContent = 'Locking…';
  try {
    await sendMutation('/api/auth/logout', 'POST', {});
    window.location.replace('/login');
  } catch (error) {
    logoutButton.disabled = false;
    logoutButton.textContent = logoutButton.dataset.label || 'Lock workspace ↗';
    showToast(error.message || 'Unable to lock the workspace.');
  }
}

projectGrid.addEventListener('click', handleProjectGridClick);
retryButton?.addEventListener('click', loadProjects);
logoutButton?.addEventListener('click', lockWorkspace);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalRoot.firstElementChild) closeModal();
});
loadProjects();
