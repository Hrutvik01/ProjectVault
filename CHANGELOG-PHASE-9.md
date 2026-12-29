# Phase 9 — Document Management

- Added authenticated project-document list, upload, download/preview, update and soft-delete endpoints.
- Added private Vercel Blob storage integration using the current `@vercel/blob` SDK.
- Added PDF, DOCX and TXT allowlisting, signature/UTF-8 validation, metadata validation, SHA-256 checksums and a 4 MB request limit.
- Added document library UI inside the exact-reference project modal.
- Added folder destination selection, upload progress, recent-document panels, inline preview for PDF/TXT, download, edit and soft-delete actions.
- Kept MongoDB as metadata source of truth and retained original files in private Blob storage.
- Added 12 validator tests and 3 authenticated-route tests.
