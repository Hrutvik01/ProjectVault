# Phase 6 Changelog

## Added
- Create-project dialog and API.
- Edit-project dialog and API.
- Favorite/unfavorite action on project cards.
- Confirmed soft-delete action.
- Automatic persistent project numbering backed by WorkspaceSettings.
- Server validation for names, descriptions, icon keys, colors and editable fields.
- Case-insensitive duplicate active-project name prevention.
- Dashboard refresh after successful mutations.
- New Phase 6 dialog/action styling.

## Security and data behavior
- Mutations remain behind the existing authentication and CSRF middleware.
- General updates cannot set server-owned properties.
- Project deletion sets `deletedAt`; no project or resource data is permanently purged.

## Deferred
- Nested folders and project contents workspace (Phases 7–8).
- Trash/recovery interface (Phase 17).
- Full backup/export and storage reliability (Phase 17).
