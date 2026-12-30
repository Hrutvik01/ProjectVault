const THEME_KEY = 'project-vault-theme';
const root = document.documentElement;
const VALID_THEMES = new Set(['light', 'dark', 'system']);

function readLocalPreference() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (VALID_THEMES.has(saved)) return saved;
  } catch { /* Storage may be unavailable; use the system preference. */ }
  return 'system';
}

let themePreference = readLocalPreference();

function systemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolvedTheme(preference) {
  return preference === 'system' ? systemTheme() : preference;
}

function applyTheme(preference) {
  const theme = resolvedTheme(preference);
  root.dataset.theme = theme;
  root.dataset.themePreference = preference;
  const button = document.querySelector('[data-pv-theme-toggle]');
  if (button) {
    const dark = theme === 'dark';
    button.innerHTML = `<span aria-hidden="true">${dark ? '☀' : '◐'}</span><span>${dark ? 'Light mode' : 'Dark mode'}</span>`;
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    button.setAttribute('aria-pressed', String(dark));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#171b1e' : '#eef1f2');
  document.querySelectorAll('[data-setting-theme]').forEach((control) => {
    const selected = control.dataset.settingTheme === preference;
    control.classList.toggle('selected', selected);
    control.setAttribute('aria-pressed', String(selected));
    const check = control.querySelector('.settings-theme-check');
    if (check) check.textContent = selected ? '✓' : '';
  });
}

async function persistThemePreference(theme) {
  const csrfResponse = await fetch('/api/auth/csrf', {
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });
  const csrfBody = await csrfResponse.json().catch(() => null);
  const csrfToken = csrfBody?.data?.csrfToken;
  if (!csrfResponse.ok || !csrfToken) throw new Error('Secure settings request could not be started.');

  const response = await fetch('/api/settings', {
    method: 'PATCH',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
      Accept: 'application/json'
    },
    body: JSON.stringify({ theme })
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || body?.success !== true) {
    throw new Error(body?.error?.message || 'Theme preference could not be saved.');
  }
}

export function getThemePreference() {
  return themePreference;
}

export async function setThemePreference(theme, { persist = true } = {}) {
  if (!VALID_THEMES.has(theme)) throw new TypeError('Unsupported theme preference.');
  themePreference = theme;
  try { localStorage.setItem(THEME_KEY, theme); } catch { /* The current page can still use the selected theme. */ }
  applyTheme(theme);
  window.dispatchEvent(new CustomEvent('pv:theme-preference-change', { detail: { theme } }));
  if (!persist) return { synced: true };
  try {
    await persistThemePreference(theme);
    return { synced: true };
  } catch {
    return { synced: false };
  }
}

async function syncThemePreference() {
  try {
    const response = await fetch('/api/settings', {
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json' }
    });
    const body = await response.json().catch(() => null);
    const saved = body?.data?.settings?.theme;
    if (response.ok && body?.success === true && VALID_THEMES.has(saved)) {
      await setThemePreference(saved, { persist: false });
    }
  } catch { /* Keep the last local preference when the settings API is unavailable. */ }
}

applyTheme(themePreference);

function attachThemeControls() {
  const button = document.querySelector('[data-pv-theme-toggle]');
  if (button) {
    button.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      void setThemePreference(next);
    });
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', attachThemeControls, { once: true });
} else {
  attachThemeControls();
}

window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  if (themePreference === 'system') applyTheme('system');
});

void syncThemePreference();
