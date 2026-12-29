PROJECT VAULT — PHASE 9
DOCUMENT MANAGEMENT

WHAT THIS PHASE ADDS
- Upload PDF, DOCX and TXT documents to a project's private document library.
- Save document metadata in MongoDB and original file bytes in a PRIVATE Vercel Blob store.
- Upload progress, list, preview supported PDF/TXT, download, edit title/description and soft-delete.
- Save documents at the project root or inside any existing nested folder.
- Show newly uploaded documents in Recently Added and the Recent navigation view.
- Server-side checks for file extension, basic file signature/UTF-8, title, description and size.
- Authenticated and CSRF-protected endpoints. Private files are streamed only after checking the owning project and document record.

IMPORTANT LIMIT
- This phase accepts files up to 4 MB. Vercel Functions have a 4.5 MB request-body limit, so the server upload path intentionally stays below that ceiling. A future large-file client-upload flow can extend this without changing the Resource schema.

MERGE
1. Download ProjectVault-Phase-9.zip to Downloads.
2. In PowerShell:
   cd K:\ProjectVault-Phase-1\ProjectVault
   $backup = Join-Path $env:TEMP ("ProjectVault-Phase-9-Backup-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
   New-Item -ItemType Directory -Path $backup -Force | Out-Null
   Copy-Item .\src\app.js, .\public\index.html, .\public\js\dashboard.js -Destination $backup -Force
   Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\ProjectVault-Phase-9.zip" -DestinationPath "$env:TEMP\ProjectVault-Phase-9" -Force
   Copy-Item "$env:TEMP\ProjectVault-Phase-9\pv-phase9\*" "." -Recurse -Force

INSTALL THE BLOB SDK
   npm install @vercel/blob@^2.5.0

PRIVATE BLOB STORE SETUP (REQUIRED BEFORE UPLOAD TESTS)
1. Open Vercel Dashboard → Project Vault → Storage.
2. Create a new Blob store. Select PRIVATE access (not Public).
3. Connect the store to the Project Vault project for Production and Preview. Connect Development too if shown.
4. Production uses Vercel OIDC automatically when the private store is connected to the project.
5. For local testing outside Vercel, create/read a Blob read-write token from the store's Connect settings and add it as BLOB_READ_WRITE_TOKEN in .env.local only. Do not paste it into chat or commit it.
6. Never put BLOB_READ_WRITE_TOKEN in frontend code, public environment variables or GitHub.

VERIFY
   npm run check
   npm test
   git diff --check
Expected full suite after Phase 9: 71 tests (56 existing + 12 document validation + 3 protected-route tests).

LOCAL RUN
   node --env-file=.env.local --watch src/server.js
Open http://localhost:3000 → PIN login → open a project → Documents → Upload document.

MANUAL TESTS
- Upload a small valid PDF, DOCX and UTF-8 TXT.
- Check upload progress and document metadata.
- Preview PDF/TXT in a new tab; download each file.
- Edit title and description; refresh and confirm they persist.
- Upload a document into a nested folder and confirm its folder path is shown.
- Soft-delete a document and confirm it disappears from the active library.
- Confirm the document appears in Recently Added.
- Confirm private Blob URLs/pathnames are not returned to the browser API response.

SAFETY
- Delete is a soft delete; the private Blob remains stored for future Trash/recovery in Phase 17.
- Uploads over 4 MB and other file types are rejected.
- Don't use destructive tests on valuable production records. Prefer a disposable test project.
- Do not deploy until the local checks, private Blob setup and manual upload/download checks pass.
