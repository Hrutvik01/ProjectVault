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
  folder: '▤', code: '⌘', brain: '◉', globe: '◎', briefcase: '▣', palette: '◈',
  book: '▤', chart: '▥', camera: '▧', database: '▦', star: '✧', layers: '◇'
});
const PROJECT_COLORS = Object.freeze([
  ['amber', '#E8A72A', '#FFF1CE'], ['coral', '#E96D50', '#FFE5DD'],
  ['brown', '#927969', '#EEE6E0'], ['green', '#35A66B', '#DFF4E7'],
  ['teal', '#25A6AD', '#DEF3F3'], ['blue', '#3479C8', '#E2EEFB'],
  ['slate', '#697F9B', '#E7EDF4'], ['purple', '#8D5BB0', '#F0E7F6'],
  ['pink', '#D64F91', '#FAE4EF']
]);
const TYPES = Object.freeze([
  { id: 'documents', name: 'Documents', desc: 'PDF, DOCX, TXT', icon: '▤', tone: '#D45E64', soft: '#FAE8E9' },
  { id: 'images', name: 'Images', desc: 'UI, wireframes & visuals', icon: '▧', tone: '#4C82C7', soft: '#E7F0FC' },
  { id: 'links', name: 'Links', desc: 'Websites, GitHub & docs', icon: '↗', tone: '#348F87', soft: '#E2F3F0' },
  { id: 'chats', name: 'AI Chats', desc: 'ChatGPT, Claude & more', icon: '◉', tone: '#8A68B5', soft: '#F0EAFA' },
  { id: 'archives', name: 'Archives', desc: 'ZIP & project assets', icon: '▣', tone: '#B17D3E', soft: '#F7EDDE' },
  { id: 'notes', name: 'Notes', desc: 'Ideas, decisions & context', icon: '✎', tone: '#C58B36', soft: '#FBF1DF' }
]);

let projects = [];
let currentView = 'projects';
let searchText = '';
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
  const name = String(project.name || '').toLowerCase();
  if (name.includes('linkvault')) return '↗';
  if (name.includes('memora')) return '✦';
  if (name.includes('ruvia') || name.includes('ai lab')) return '⌘';
  return ICONS[project.icon] || ICONS.folder;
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

function projectCard(project, index) {
  const number = Number.isInteger(project.projectNumber) && project.projectNumber > 0 ? project.projectNumber : index + 1;
  const accent = safeColor(project.color, index);
  const id = escapeHtml(project.id);
  const name = escapeHtml(project.name);
  const description = escapeHtml(project.description || 'Your dedicated space for project files, references and conversations.');
  const resourceCount = Number.isFinite(project.resourceCount) ? project.resourceCount : 0;
  const folderCount = Number.isFinite(project.folderCount) ? project.folderCount : 0;
  return `
    <article class="project-card" data-project-id="${id}" style="--accent:${accent};--tint:color-mix(in srgb,${accent},#fff 84%)" tabindex="0" role="button" aria-label="Open ${name}">
      <div class="project-main">
        <div class="project-icon" aria-hidden="true">${iconFor(project)}</div>
        <div class="project-name">${name}</div>
        <div class="project-desc">${description}</div>
        <div class="project-meta"><span>▤ ${resourceCount} resources</span><span>▣ ${folderCount} folders</span></div>
      </div>
      <div class="card-strip">
        <span class="project-number">${String(number).padStart(2, '0')}</span>
        <button class="card-more" data-project-menu="${id}" type="button" aria-label="${name} options" title="Project options">···</button>
      </div>
    </article>`;
}

function addCard() {
  return `<button class="add-card" id="addProject" type="button"><span class="add-plus">＋</span><strong>Create a project</strong><small>Start with a new project folder</small></button>`;
}

function renderRecentPanel() {
  if (recentList) {
    recentList.innerHTML = '<div class="empty">Your recently added resources will appear here once document, image, link, chat and note storage is enabled.</div>';
  }
}

function render() {
  const filtered = projects.filter((project) =>
    `${project.name || ''} ${project.description || ''}`.toLowerCase().includes(searchText)
  );
  let visible = filtered;
  if (currentView === 'favorites') visible = filtered.filter((project) => project.isFavorite === true);
  if (currentView === 'projects') {
    sectionTitle.textContent = 'Your projects';
    projectGrid.innerHTML = visible.map(projectCard).join('') + (visible.length === 0
      ? '<div class="empty-projects"><strong>Your project space is ready.</strong>Create a project to give your folders, documents, links, notes and other resources a home.</div>' : '') + addCard();
    projectCount.textContent = `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`;
  } else if (currentView === 'favorites') {
    sectionTitle.textContent = 'Favorite projects';
    projectGrid.innerHTML = visible.map(projectCard).join('') + (visible.length === 0
      ? '<div class="empty-projects"><strong>No favorite projects yet.</strong>Use a project’s options menu to add it to favorites.</div>' : '');
    projectCount.textContent = `${visible.length} favorites`;
  } else {
    sectionTitle.textContent = 'Recently added';
    projectGrid.innerHTML = '<div class="empty-projects"><strong>No resources have been added yet.</strong>Recently added documents, images, links, AI chat references and notes will appear here when resource management is enabled.</div>';
    projectCount.textContent = 'Recent resources';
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

  const menuButton = event.target.closest('[data-project-menu]');
  if (menuButton) {
    event.stopPropagation();
    const card = menuButton.closest('.project-card');
    const existing = card.querySelector('.project-menu');
    closeProjectMenus();
    if (!existing) {
      const project = projects.find((item) => item.id === menuButton.dataset.projectMenu);
      if (project) card.querySelector('.card-strip').insertAdjacentHTML('beforeend', projectMenuMarkup(project));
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

function openProjectForm(mode, project = null) {
  const editing = mode === 'edit';
  const selectedColor = safeColor(project?.color || PROJECT_COLORS[5][1]).toUpperCase();
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop>
      <section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="projectFormTitle">
        <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">PROJECT VAULT　/　${editing ? 'EDIT PROJECT' : 'NEW PROJECT'}</div><button class="close-btn" type="button" data-modal-close aria-label="Close">×</button></div>
          <div class="modal-project-name" id="projectFormTitle" style="margin-top:18px">${editing ? 'Edit project' : 'Create a project'}</div>
          <div class="modal-project-desc">${editing ? 'Update your project details.' : 'Give this project its own space.'}</div>
        </header>
        <div class="modal-body"><form id="projectForm" class="form-grid">
          <div class="field"><label for="projectName">PROJECT NAME</label><input id="projectName" name="name" maxlength="120" required autocomplete="off" placeholder="e.g. My next idea" value="${escapeHtml(project?.name || '')}"></div>
          <div class="field"><label for="projectDescription">DESCRIPTION</label><textarea id="projectDescription" name="description" maxlength="1000" placeholder="What is this project about?">${escapeHtml(project?.description || '')}</textarea></div>
          <div class="field"><label>PROJECT COLOR</label><div class="color-options">${colorChoices(selectedColor)}</div></div>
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
  modalRoot.querySelector('#projectForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const errorRegion = modalRoot.querySelector('#projectFormError');
    const payload = {
      name: form.elements.name.value,
      description: form.elements.description.value,
      icon: project?.icon || 'folder',
      color: form.querySelector('input[name="color"]:checked')?.value || selectedColor
    };
    submit.disabled = true;
    submit.textContent = editing ? 'Saving…' : 'Creating…';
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
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">REMOVE PROJECT</div><button class="close-btn" type="button" data-modal-close aria-label="Close">×</button></div>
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
    button.textContent = 'Removing…';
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
  return folders.map((folder) => `<button class="subfolder-chip" type="button" data-open-folder="${escapeHtml(folder.id)}"><span>▰</span><b>${escapeHtml(folder.name)}</b><span class="muted">${folder.childCount} subfolders</span></button>`).join('');
}

async function openProjectWorkspace(project) {
  const icon = iconFor(project);
  const accent = safeColor(project.color);
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal" role="dialog" aria-modal="true" aria-labelledby="workspaceTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">MY WORKSPACE　›　PROJECTS　›　${escapeHtml(project.name.toUpperCase())}</div><button class="close-btn" type="button" data-modal-close aria-label="Close project">×</button></div>
        <div class="modal-project-line"><div class="modal-project-icon" style="background:linear-gradient(145deg,${accent},${accent}bb)">${icon}</div><div><div class="modal-project-name" id="workspaceTitle">${escapeHtml(project.name)}</div><div class="modal-project-desc">${escapeHtml(project.description || 'Your dedicated project workspace.')}</div></div></div>
        <div class="modal-toolbar"><button class="btn dark small" type="button" data-add-resource>＋ Add resource</button><button class="btn light small" type="button" data-new-folder>＋ New folder</button><button class="btn light small" type="button" data-edit-project>Edit project</button></div>
      </header>
      <div class="modal-body"><section id="categoryHome"><div class="modal-section-head"><div><div class="modal-section-title">Project resources</div><div class="modal-section-sub">Choose a resource type to browse everything saved in this project.</div></div><div class="section-meta">${project.resourceCount || 0} items</div></div>
        <div class="resource-type-grid">${TYPES.map((type) => `<button class="resource-type-card" type="button" data-category="${type.id}" style="--tone:${type.tone};--soft:${type.soft}"><span class="type-symbol">${type.icon}</span><span><span class="type-name">${type.name}</span><span class="type-desc" style="display:block">${type.desc}</span></span><span class="type-count">${Number(project.resourceCount || 0) === 0 ? '0' : '—'}</span></button>`).join('')}</div>
        <div class="subfolder-section"><div class="modal-section-head"><div><div class="modal-section-title">Folders</div><div class="modal-section-sub">Create your own subfolders to organize the project further.</div></div><button class="btn light small" type="button" data-new-folder>＋ New folder</button></div><div class="subfolder-list" id="projectFolderChips"><span class="muted">Loading folders…</span></div></div>
      </section><section class="category-view" id="categoryView"></section></div>
    </section></div>`, '[data-modal-close]');

  const backdrop = modalRoot.querySelector('[data-modal-backdrop]');
  backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelectorAll('[data-new-folder]').forEach((button) => button.addEventListener('click', () => openFolderManager(project, null)));
  modalRoot.querySelector('[data-edit-project]').addEventListener('click', () => openProjectForm('edit', project));
  modalRoot.querySelector('[data-add-resource]').addEventListener('click', () => showToast('Resource creation will be connected in the upcoming resource phases.'));
  modalRoot.querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => showProjectCategory(project, button.dataset.category)));
  try {
    const data = await fetchFolders(project, null);
    const chipContainer = modalRoot.querySelector('#projectFolderChips');
    if (chipContainer) chipContainer.innerHTML = projectFolderChips(project, data.folders || []);
    chipContainer?.querySelectorAll('[data-open-folder]').forEach((button) => button.addEventListener('click', () => openFolderManager(project, button.dataset.openFolder)));
  } catch (error) {
    const chipContainer = modalRoot.querySelector('#projectFolderChips');
    if (chipContainer) chipContainer.innerHTML = `<span class="subfolder-empty">${escapeHtml(error.message || 'Folders could not be loaded.')}</span>`;
  }
}

function showProjectCategory(project, categoryId) {
  const type = TYPES.find((item) => item.id === categoryId);
  if (!type) return;
  const home = modalRoot.querySelector('#categoryHome');
  const view = modalRoot.querySelector('#categoryView');
  if (!home || !view) return;
  home.style.display = 'none';
  view.classList.add('active');
  view.innerHTML = `
    <button class="category-back" type="button" id="backCategories">← ALL PROJECT RESOURCES</button>
    <div class="category-head"><div class="category-heading"><span class="type-symbol" style="--tone:${type.tone};--soft:${type.soft};background:${type.soft};color:${type.tone}">${type.icon}</span><div><h3>${type.name}</h3><p>${type.desc}</p></div></div><div><button class="btn dark small" type="button" data-add-resource>＋ Add ${type.name === 'AI Chats' ? 'chat' : type.name.slice(0, -1).toLowerCase()}</button></div></div>
    <div class="item-list"><div class="item-empty"><strong>No ${type.name.toLowerCase()} yet</strong>${type.name} saved to this project will appear here when resource management is enabled.<br><br>The project workspace and category layout are ready; this category’s storage is being added in its dedicated phase.</div></div>`;
  view.querySelector('#backCategories').addEventListener('click', () => { view.classList.remove('active'); home.style.display = ''; view.innerHTML = ''; });
  view.querySelector('[data-add-resource]').addEventListener('click', () => showToast('This resource type is coming in its dedicated phase.'));
}

function folderBreadcrumbs(project, crumbs) {
  return `<button type="button" data-folder-parent="root">${escapeHtml(project.name)}</button>` +
    (crumbs || []).map((crumb, index) => `<span>›</span><button type="button" data-folder-parent="${escapeHtml(crumb.id)}" ${index === crumbs.length - 1 ? 'aria-current="page"' : ''}>${escapeHtml(crumb.name)}</button>`).join('');
}

async function openFolderManager(project, parentFolderId = null) {
  let data;
  try { data = await fetchFolders(project, parentFolderId); }
  catch (error) { showToast(error.message || 'Folders could not be loaded.'); return; }
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal folder-manager-modal" role="dialog" aria-modal="true" aria-labelledby="folderManagerTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">PROJECT ${String(project.projectNumber || '').padStart(2, '0')}　/　FOLDERS</div><button class="close-btn" type="button" data-modal-close aria-label="Close">×</button></div>
        <div class="modal-project-name" id="folderManagerTitle" style="margin-top:18px">${escapeHtml(project.name)}</div><div class="modal-project-desc">Your folder structure</div></header>
      <div class="modal-body"><nav class="folder-crumbs" aria-label="Folder location">${folderBreadcrumbs(project, data.breadcrumbs)}</nav>
        <div class="folder-toolbar"><div><div class="modal-section-title">Folders</div><div class="modal-section-sub">${data.totalFolders || 0} folders in this project</div></div><button class="btn dark small" type="button" id="createFolderButton">＋ New folder</button></div>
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
  return folders.map((folder) => `<article class="folder-row"><button class="folder-open" type="button" data-folder-open="${escapeHtml(folder.id)}"><span class="resource-icon">▰</span><span><strong>${escapeHtml(folder.name)}</strong><small>${folder.childCount || 0} subfolders</small></span><span style="margin-left:auto">›</span></button><div class="folder-row-actions"><button type="button" data-folder-rename="${escapeHtml(folder.id)}" title="Rename">✎</button><button type="button" data-folder-move="${escapeHtml(folder.id)}" title="Move">↗</button><button class="danger" type="button" data-folder-delete="${escapeHtml(folder.id)}" title="Delete empty folder">×</button></div></article>`).join('');
}

function openFolderForm(project, parentFolderId, folder = null) {
  const editing = Boolean(folder);
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="folderFormTitle">
      <header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">${editing ? 'RENAME FOLDER' : 'NEW FOLDER'}</div><button class="close-btn" type="button" data-modal-close>×</button></div><div class="modal-project-name" id="folderFormTitle" style="margin-top:18px">${editing ? 'Rename folder' : 'Create a folder'}</div><div class="modal-project-desc">${editing ? 'Choose a new name for this folder.' : 'Folders can contain more folders at any depth.'}</div></header>
      <div class="modal-body"><form id="folderForm" class="form-grid"><div class="field"><label for="folderName">FOLDER NAME</label><input id="folderName" name="name" required maxlength="120" value="${escapeHtml(folder?.name || '')}" placeholder="e.g. UI References"></div><div class="form-error" id="folderFormError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">${editing ? 'Save name' : 'Create folder'}</button></div></form></div>
    </section></div>`, '#folderName');
  modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#folderForm').addEventListener('submit', async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('[type="submit"]');
    const error = modalRoot.querySelector('#folderFormError');
    submit.disabled = true; submit.textContent = editing ? 'Saving…' : 'Creating…'; error.hidden = true;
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
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="moveFolderTitle"><header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">MOVE FOLDER</div><button class="close-btn" type="button" data-modal-close>×</button></div><div class="modal-project-name" id="moveFolderTitle" style="margin-top:18px">Choose a new home.</div><div class="modal-project-desc">Moving ${escapeHtml(folder.name)} also updates the paths of its subfolders.</div></header>
      <div class="modal-body"><form id="moveFolderForm" class="form-grid"><div class="field"><label for="folderDestination">DESTINATION</label><select id="folderDestination"><option value="">Project root</option>${options}</select></div><div class="form-error" id="moveFolderError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" type="submit">Move folder</button></div></form></div></section></div>`, '#folderDestination');
  modalRoot.querySelector('#folderDestination').value = folder.parentFolderId || '';
  modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#moveFolderForm').addEventListener('submit', async (event) => {
    event.preventDefault(); const button = event.currentTarget.querySelector('[type="submit"]'); const error = modalRoot.querySelector('#moveFolderError');
    button.disabled = true; button.textContent = 'Moving…';
    try { await sendMutation(`${projectFolderUrl(project)}/${encodeURIComponent(folder.id)}`, 'PATCH', { parentFolderId: modalRoot.querySelector('#folderDestination').value || null }); showToast('Folder moved.'); await openFolderManager(project, returnParentId); }
    catch (err) { error.textContent = err.message || 'Folder could not be moved.'; error.hidden = false; button.disabled = false; button.textContent = 'Move folder'; }
  });
}

function openFolderDelete(project, parentFolderId, folder) {
  mountModal(`
    <div class="modal-backdrop open" data-modal-backdrop><section class="project-modal form-modal" role="dialog" aria-modal="true" aria-labelledby="deleteFolderTitle"><header class="modal-hero"><div class="modal-topline"><div class="breadcrumb">DELETE FOLDER</div><button class="close-btn" type="button" data-modal-close>×</button></div><div class="modal-project-name" id="deleteFolderTitle" style="margin-top:18px">Move this folder out?</div><div class="modal-project-desc">${escapeHtml(folder.name)}</div></header>
      <div class="modal-body"><p class="item-empty">Only an empty folder can be deleted. Folders containing subfolders or resources must be emptied first. This is a soft delete.</p><div class="form-error" id="deleteFolderError" hidden></div><div class="modal-actions"><button class="btn light" type="button" data-modal-close>Cancel</button><button class="btn dark" id="confirmFolderDelete" type="button">Move to deleted</button></div></div></section></div>`, '#confirmFolderDelete');
  modalRoot.querySelector('[data-modal-backdrop]').addEventListener('click', (event) => { if (event.target === event.currentTarget) closeModal(); });
  modalRoot.querySelectorAll('[data-modal-close]').forEach((button) => button.addEventListener('click', closeModal));
  modalRoot.querySelector('#confirmFolderDelete').addEventListener('click', async (event) => {
    const button = event.currentTarget; const error = modalRoot.querySelector('#deleteFolderError'); button.disabled = true; button.textContent = 'Removing…';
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

function setView(view) {
  currentView = view;
  closeProjectMenus();
  render();
}

projectGrid.addEventListener('click', handleGridClick);
projectGrid.addEventListener('keydown', handleGridKeydown);
document.querySelector('#retryProjects')?.addEventListener('click', loadProjects);
document.querySelector('#newProjectTop')?.addEventListener('click', () => openProjectForm('create'));
document.querySelector('#quickCapture')?.addEventListener('click', () => showToast('Quick capture will be connected in the resource-management phases.'));
document.querySelector('#quickFavorites')?.addEventListener('click', () => setView('favorites'));
document.querySelector('#captureNav')?.addEventListener('click', () => showToast('Quick capture will be connected in the resource-management phases.'));
document.querySelectorAll('[data-view]').forEach((button) => button.addEventListener('click', () => setView(button.dataset.view)));
searchInput?.addEventListener('input', (event) => { searchText = event.target.value.trim().toLowerCase(); render(); });
logoutButton?.addEventListener('click', lockWorkspace);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalRoot.firstElementChild) closeModal();
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.project-card')) closeProjectMenus();
});

loadProjects();
