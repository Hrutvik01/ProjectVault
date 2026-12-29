# Project Vault — Phase 4 UI Design System

## Files in this overlay
- `public/css/design-system.css` — design tokens, reusable buttons/fields/cards/modal/toast styles, theme variables, responsive and reduced-motion rules.
- `public/js/theme.js` — light/dark theme preference with safe localStorage fallback.

## Merge instructions
Copy the `public` folder from this ZIP into the existing ProjectVault folder and merge/overwrite only when prompted. Do not delete or replace the existing project directory.

## Connect the design system to the app
Add the following stylesheet after the existing CSS links in both `public/index.html` and `public/login.html`:

```html
<link rel="stylesheet" href="/css/design-system.css">
```

Add the theme module in both pages (before `</head>`):

```html
<script type="module" src="/js/theme.js"></script>
```

Add a toggle control wherever the page header should expose it:

```html
<button class="pv-theme-toggle" type="button" data-pv-theme-toggle>
  <span aria-hidden="true">◐</span><span>Dark mode</span>
</button>
```

## Reusable classes
- `.pv-button .pv-button-primary` / `.pv-button-secondary` / `.pv-button-quiet`
- `.pv-icon-button`
- `.pv-field`
- `.pv-card`
- `.pv-modal-backdrop` + `.pv-modal`
- `.pv-toast-region` + `.pv-toast`
- `.pv-resource-export` — visual treatment reserved for the future Download Complete Project action.

## Important scope boundary
This phase establishes visual primitives only. It does not add project CRUD, folders, resource upload, ZIP export endpoints, or pretend the export button is functional. Complete project export is scheduled for Phase 17 and tested in Phase 20.

## Verification
After merging and linking the stylesheet/module, run:

```powershell
npm run check
npm test
```

The existing authentication and health routes must remain unchanged.
