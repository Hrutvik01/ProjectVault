# Phase 9 Fix 1 — Project-root document uploads

- Normalize the document form's `folderId=root` sentinel into MongoDB `folderId: null`.
- Keep strict 24-character ObjectId validation for nested-folder destinations.
- Add tests for root, valid folder IDs, and invalid folder IDs.
