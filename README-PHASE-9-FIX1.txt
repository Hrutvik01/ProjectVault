PROJECT VAULT — PHASE 9 FIX 1

FIX
The document upload form uses folderId=root for project-root uploads. The server previously validated the literal string "root" as a MongoDB ObjectId and rejected it. This patch normalizes root/empty folder destinations to folderId=null before validation. Real folder destinations continue to require a 24-character MongoDB ObjectId.

FILES
- src/controllers/documents.controller.js
- src/validators/document-input.js
- tests/document-input.test.js

MERGE
Extract the ZIP and copy the contents of pv-phase9-fix1 into the project root, preserving folders.

VERIFY
  npm run check
  npm test

The three new tests cover root normalization, valid nested-folder IDs, and malformed IDs. Expected full suite: 74 tests.

No database migration or Vercel settings change is required. Restart the local Node server after merging.
