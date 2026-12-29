# Phase 9 — Document Management

## Architecture

- MongoDB `resources` collection stores a `DOCUMENT` record and its metadata.
- Private Vercel Blob stores the original file bytes.
- A resource record stores the Blob pathname/URL privately on the server, MIME type, filename, byte size, SHA-256 checksum and upload status.
- API responses intentionally omit the private Blob pathname and URL.
- Every endpoint runs after the existing authenticated-session and CSRF middleware.
- Downloads resolve a document by its MongoDB resource ID and owning project before calling `get(pathname, { access: 'private' })`; clients cannot choose arbitrary Blob pathnames.

## Supported formats

| Extension | MIME type | Preview |
|---|---|---|
| PDF | `application/pdf` | Browser inline preview |
| DOCX | `application/vnd.openxmlformats-officedocument.wordprocessingml.document` | Download |
| TXT | `text/plain; charset=utf-8` | Browser inline preview |

Maximum upload size is 4 MiB because Vercel Functions enforce a 4.5 MB request-body limit. The cap is checked in the UI, controller and Express raw-body parser.

## API

- `GET /api/projects/:projectId/documents?folderId=all|root|<folderId>` — list documents and folder paths.
- `POST /api/projects/:projectId/documents?filename=...&title=...&description=...&folderId=...` — binary `application/octet-stream` upload with `X-CSRF-Token`.
- `GET /api/projects/:projectId/documents/:documentId/download` — authenticated download.
- `GET /api/projects/:projectId/documents/:documentId/download?inline=1` — inline PDF/TXT preview; other formats stay attachments.
- `PATCH /api/projects/:projectId/documents/:documentId` — update title/description.
- `DELETE /api/projects/:projectId/documents/:documentId` — soft delete only.
- `GET /api/documents/recent` — authenticated recent-document list.

## Storage configuration

Use a **Private** Blob store. Vercel deployments use OIDC when the store is connected to the project. Local development can use `BLOB_READ_WRITE_TOKEN` in the ignored `.env.local` file. Never expose the token to the browser or commit it.

The SDK is installed with `npm install @vercel/blob@^2.5.0`.

## Deletion and recovery

Document delete only sets MongoDB `deletedAt`; it intentionally does not call Blob `del()`. Phase 17 will provide Trash/recovery and controlled permanent cleanup.
