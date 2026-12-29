# Project Vault — Exact Reference UI Overlay

This overlay replaces only the authenticated workspace page, its dashboard client script, and its dashboard stylesheet. It is based directly on the HTML/CSS reference supplied by the user.

## Files

- `public/index.html`
- `public/css/reference-ui.css`
- `public/js/dashboard.js`

## What is preserved

- Existing PIN authentication, session cookies, CSRF protection, logout endpoint, and MongoDB connection.
- Phase 6 project APIs: list, create, edit, favorite, and soft-delete.
- Phase 7 nested-folder APIs: list, create, rename, move, and soft-delete empty folders.
- Server-side persistence. No demo project seed data or project/resource LocalStorage is introduced.
- Existing theme preference script (`public/js/theme.js`). Theme preference remains local to the browser, not project data.

## What the reference UI includes

- Top bar with Project Vault branding, project search, theme control, lock-workspace control, and New Project.
- Matching hero, three-column numbered project cards, colorful right-side strips, and dashed add-project card.
- Recently Added and Quick Access panels.
- Floating Projects / Recent / Favorites / Capture navigation.
- Large project contents modal with project header, toolbar, six pastel resource category cards in a 3-by-2 grid, and nested-folder chips.
- Folder navigation modal wired to the Phase 7 folder API.

## Resource categories

The category cards and category views are present to match the reference. Resource CRUD/storage is not activated by this overlay; those functions are scheduled for the dedicated resource phases. The UI shows empty-state copy rather than fake resources. Category counts show `—` if the project has resources but category-specific counts are not yet available.

## Merge

Extract the ZIP and copy the contents of `pv-reference-ui/` over the project root. The ZIP intentionally contains no backend files and does not replace `login.html`.
