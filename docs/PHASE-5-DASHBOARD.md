# Project Vault — Phase 5: Dashboard

## Included
- Replaces the temporary authenticated workspace placeholder with the Project Vault dashboard.
- Integrates the Phase 4 design system and persistent light/dark theme on both dashboard and PIN login pages.
- Adds the silver-grey dashboard layout, numbered project cards, desktop 3-column / tablet 2-column / mobile 1-column grid, empty state, and floating glass navigation.
- Adds an authenticated, read-only `GET /api/projects` endpoint backed by MongoDB. It returns project metadata and total nested-folder/resource counts without exposing storage paths or secrets.
- Keeps the existing PIN authentication, session, CSRF, login and logout flows.

## Intentionally not implemented yet
- Project create/edit/delete/favorite actions — Phase 6.
- Folder creation and management — Phase 7.
- Project contents modal — Phase 8.
- Favorites and search navigation — Phase 15.
- Settings workspace — Phase 16.
- Download Complete Project ZIP generation — Phase 17.

The dashboard's Create Project tile currently explains that project creation is coming in Phase 6. It does not create fake or local-only projects.

## Merge
Merge the contents of this package into the existing ProjectVault directory. Do not replace the whole repository. The package contains updated files and new files only.

## Verification
```powershell
npm run check
npm test
```

After tests pass, deploy through the existing GitHub/Vercel workflow. The `GET /api/projects` endpoint uses the existing `MONGODB_URI`; no new environment variables or database indexes are required.
