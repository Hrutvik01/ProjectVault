# Phase 7 — Nested Folder Management

## Included
- Unlimited nested folder levels within each project.
- Create folders at the project root or inside any open folder.
- Browse folders using breadcrumbs.
- Rename folders.
- Move folders between levels or back to the project root. Descendant `ancestorIds` are recalculated transactionally.
- Delete only empty folders using a soft delete.
- Case-insensitive duplicate sibling-name prevention.
- Folder actions are protected by the authenticated workspace session and CSRF middleware.

## How to use
1. Open the dashboard and select the folder icon on a project card (Manage folders).
2. Use **New folder** to create a folder at the current level.
3. Select a folder row to open it.
4. Use the breadcrumb trail to navigate back up.
5. Use the row actions to rename, move, or move an empty folder to deleted.

## Deletion safety
A folder can only be moved to deleted when it has no active child folders and no active resources directly attached to it. This prevents orphaned resources. Permanent deletion and recovery are not included; trash and recovery are planned for Phase 17.

## API
- `GET /api/projects/:projectId/folders?parentFolderId=root` — root children
- `GET /api/projects/:projectId/folders?parentFolderId=:folderId` — children of a folder
- `GET /api/projects/:projectId/folders?view=tree` — flat folder tree for move destinations
- `POST /api/projects/:projectId/folders` — create
- `PATCH /api/projects/:projectId/folders/:folderId` — rename and/or move
- `DELETE /api/projects/:projectId/folders/:folderId` — soft-delete an empty folder

## Important
- Project card click behavior remains unchanged; the full project contents modal is Phase 8. Folder management is opened using the folder action on each card.
- Folder moves use a MongoDB transaction because the root folder and all descendant ancestor chains must remain consistent. MongoDB Atlas supports the replica-set transaction capability required here.
- Test against your local workspace carefully. The `.env.local` URI may point at the Production database.
