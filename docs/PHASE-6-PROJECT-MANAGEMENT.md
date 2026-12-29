# Project Vault — Phase 6: Project Management

## Scope delivered

- Create projects with a name, description, icon and accent color.
- Edit project details without allowing clients to alter server-owned fields.
- Add or remove a project from Favorites.
- Move a project out of the active dashboard using a soft delete.
- Assign monotonically increasing project numbers using the existing `workspacesettings` singleton.
- Reject blank/oversized values, unsupported icons/colors and duplicate active names (case-insensitive).
- Protect every mutation with the existing authenticated session and CSRF middleware.
- Refresh the dashboard from MongoDB after each successful mutation.

## API

All routes are behind `requireAuth` and `csrfProtection` in `src/app.js`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/projects` | List active projects |
| POST | `/api/projects` | Create a project |
| PATCH | `/api/projects/:projectId` | Update name, description, icon and/or color |
| PATCH | `/api/projects/:projectId/favorite` | Set `isFavorite` to a boolean |
| DELETE | `/api/projects/:projectId` | Soft-delete a project |

Mutation requests require the existing `X-CSRF-Token` header. IDs must be 24-character MongoDB ObjectId strings.

## Number allocation

`WorkspaceSettings.lastProjectNumber` is a monotonic counter stored on the existing `primary` settings document. It is initialized from existing project numbers and the active project count, then incremented atomically. The existing unique sparse index on `projects.projectNumber` remains the final database constraint. No new Atlas collection or manually-created index is required.

## Deletion behavior

Delete sets `projects.deletedAt`; it does not permanently delete the project document or purge folders/resources. The active project list filters out deleted projects. Recovery/trash controls are planned for the later Storage & Data Reliability phase.

## Validation and security

- Names are trimmed and limited to 120 characters.
- Descriptions are limited to 1,000 characters.
- Icons are restricted to the dashboard's known icon keys.
- Colors must be 3- or 6-digit hexadecimal values.
- Unknown request properties are rejected, including attempts to set project numbers, favorite state, timestamps or deletion fields through the general edit route.
- Duplicate active names are checked case-insensitively.
- Client rendering escapes all user-provided text.
- Every write is protected by the existing session and CSRF middleware.

## Verification

Run `npm run check` and `npm test`. Phase 6 package expects 40 passing tests. Then test create, edit, favorite/unfavorite, duplicate-name rejection and soft-delete locally before committing or deploying.
