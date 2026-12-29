PROJECT VAULT — PHASE 7 PACKAGE
Nested Folder Management

MERGE
1. Download ProjectVault-Phase-7.zip to your Downloads folder.
2. Open PowerShell: 
   cd K:\ProjectVault-Phase-1\ProjectVault
   Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\ProjectVault-Phase-7.zip" -DestinationPath "$env:TEMP\ProjectVault-Phase-7" -Force
   Copy-Item "$env:TEMP\ProjectVault-Phase-7\pv-phase7\*" "." -Recurse -Force
3. Run: npm run check
4. Run: npm test

FEATURES
- Create root and nested folders at unlimited depth.
- Browse folders with breadcrumb navigation.
- Rename folders.
- Move folders to another level or to the project root. All descendant ancestorIds are updated in a MongoDB transaction.
- Soft-delete empty folders. Non-empty folders are protected.
- Duplicate sibling names are prevented case-insensitively.
- Folder APIs require authentication and CSRF for mutations.

UI
On a project card, use the folder icon action labelled Manage folders. Project-card click remains reserved for the full workspace modal in Phase 8.

SAFETY
The local .env.local file must not be committed. Your local database URI may target Production; avoid destructive experiments. Folder deletion is soft and only allowed for empty folders.

Do not deploy until local tests and manual folder checks pass.
