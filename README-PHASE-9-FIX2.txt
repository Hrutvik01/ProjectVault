PROJECT VAULT — PHASE 9 FIX 2
DOCUMENT CARD + DIRECT PREVIEW

WHAT CHANGED
- Each uploaded document is shown as a compact cover-style card.
- The card shows title, original filename, description, file size, and folder location.
- Download and Delete actions appear on the card.
- Clicking the card's preview area opens an in-app modal immediately.
- PDF and TXT use the browser's native inline preview.
- DOCX opens a text preview extracted safely as plain text; download the original DOCX for full formatting.
- Edit title/description is available in the preview modal.
- Includes the earlier Fix 1 correction for Project root uploads.

MERGE
1. Stop the local server with Ctrl+C.
2. Extract ProjectVault-Phase-9-Fix2.zip.
3. Copy the contents of pv_phase9_fix2 into the Project Vault project root, preserving folders.
4. Do not replace package.json or package-lock.json.

DEPENDENCY
   npm install mammoth@1.13.1

Your Vercel Blob SDK 3.0.1 and OIDC setup remain unchanged. Mammoth is used only to extract plain text from DOCX previews; uploaded document HTML is never rendered.

VERIFY
   node --check public/js/dashboard.js
   node --check src/controllers/documents.controller.js
   npm run check
   npm test
   npm audit

Expected application test count: 77 tests (the 74-test Phase 9 + Fix 1 suite, plus one protected preview-route test and two DOCX-preview tests).

LOCAL RUN
   node --env-file=.env.local --env-file=.env.vercel.local --watch src/server.js

MANUAL TESTS
- Upload a small PDF, DOCX, and TXT into a disposable test project.
- Confirm each appears as a compact cover card with title, original filename, description, Download, and Delete.
- Click the main card area: PDF/TXT should preview in the modal; DOCX should show its text preview.
- Click Download and verify the original file is downloaded.
- Click Delete and confirm the document is soft-deleted and removed from the active card grid.
- Refresh and confirm metadata persists.

IMPORTANT
- Keep .env.local and .env.vercel.local out of Git.
- Do not deploy until tests and manual preview/download/delete checks pass.
- Deletion is soft; the private Blob object is retained for future Trash/recovery.
