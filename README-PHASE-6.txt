PROJECT VAULT — PHASE 6 PACKAGE
Project Management

MERGE
1. Download ProjectVault-Phase-6.zip to your Downloads folder.
2. Open PowerShell and run:

   cd K:\ProjectVault-Phase-1\ProjectVault
   Expand-Archive -LiteralPath "$env:USERPROFILE\Downloads\ProjectVault-Phase-6.zip" -DestinationPath "$env:TEMP\ProjectVault-Phase-6" -Force
   Copy-Item "$env:TEMP\ProjectVault-Phase-6\pv-phase6\*" "." -Recurse -Force

3. Run verification:

   npm run check
   npm test

EXPECTED TESTS
40 tests, 40 passed, 0 failed.

LOCAL RUN
Your local .env.local file must contain MONGODB_URI and SESSION_SECRET. Start the local server with:

   node --env-file=.env.local --watch src/server.js

Then open http://localhost:3000 and sign in with your existing PIN.

FEATURES
- Create projects
- Edit project name, description, icon and color
- Favorite/unfavorite projects
- Soft-delete projects with confirmation
- Automatic, persistent project numbers
- Server-side input validation and duplicate-name prevention
- CSRF-protected API mutations

IMPORTANT
- This phase does not create folders or open the full project workspace. Those are later phases.
- Delete is a soft delete. It removes the project from the active dashboard without permanently erasing its record or project resources.
- The local app uses the MongoDB database configured in .env.local. Treat the database as production data unless you intentionally configured a separate development database.
- Never commit or share .env, .env.local, MongoDB credentials, PINs or session secrets.
- Do not deploy until all tests pass and all local feature checks are complete.
