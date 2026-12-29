const THEME_KEY = 'project-vault-theme';
const root = document.documentElement;

function getPreferredTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* Storage may be unavailable; use the system preference. */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  root.dataset.theme = theme;
  const button = document.querySelector('[data-pv-theme-toggle]');
  if (button) {
    const dark = theme === 'dark';
    button.innerHTML = `<span aria-hidden="true">${dark ? '☀' : '◐'}</span><span>${dark ? 'Light mode' : 'Dark mode'}</span>`;
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    button.setAttribute('aria-pressed', String(dark));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#171b1e' : '#eef1f2');
}

applyTheme(getPreferredTheme());

document.addEventListener('DOMContentLoaded', () => {
  const button = document.querySelector('[data-pv-theme-toggle]');
  if (!button) return;
  applyTheme(root.dataset.theme || getPreferredTheme());
  button.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(THEME_KEY, next); } catch { /* Theme still changes for this page. */ }
    applyTheme(next);
  });
});
