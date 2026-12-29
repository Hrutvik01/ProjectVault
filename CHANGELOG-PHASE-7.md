# Project Vault — Phase 7 changelog

## Nested folder management
- Added authenticated folder listing, creation, rename, move, and soft-delete APIs.
- Added unlimited-depth parent/ancestor relationships using the existing Folder model.
- Moving a folder updates the ancestor chain for every descendant inside a MongoDB transaction.
- Added cycle prevention and same-project parent validation.
- Duplicate sibling names are rejected case-insensitively.
- Non-empty folders cannot be deleted; they must be emptied first.
- Added a dashboard folder-management action and a breadcrumb-based folder browser.
- Added a move destination picker, inline child counts, and empty-state UI.
