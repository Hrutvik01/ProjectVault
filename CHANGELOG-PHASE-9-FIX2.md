# Project Vault — Phase 9 Fix 2

## Document card and preview experience
- Replaced document rows with compact cover-style cards in a responsive grid.
- Cards display the document title, original filename, description, file size, and saved folder.
- Download and Delete actions are visible on each card. These actions do not trigger preview.
- Clicking the card's main surface opens an in-app preview modal.
- PDF and TXT preview in the browser's native viewer. DOCX preview extracts readable text into a plain-text viewer; the original DOCX remains downloadable.
- Edit details remains available inside the preview modal.
- Included the Phase 9 Fix 1 root-folder ID normalization so root uploads send a null folder reference to MongoDB.

## Security
- Preview requests use the authenticated document API and verify project/document ownership before fetching private Blob content.
- DOCX preview uses Mammoth `extractRawText` only; it does not render HTML from an untrusted uploaded document.
- Private previews send `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff`, and same-origin frame protection.
- Delete remains a soft delete; the original private Blob is retained for recovery.
