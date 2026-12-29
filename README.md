# Project Vault

**Every Project. Every Resource. One Workspace.**

Phase 1 foundation package for a private, single-owner project and knowledge management workspace.

## Included in this ZIP

- Express 5 application foundation using ES Modules.
- Vercel-detectable Express entry point at `src/index.js`.
- Local development server at `src/server.js`.
- Static frontend foundation in `public/`.
- Helmet security headers and bounded JSON request parsing.
- Health endpoints: `/api/health` and `/healthz`.
- Centralized 404 and error handlers.
- Environment example and Git ignore rules.
- Basic automated health-route tests using Node's built-in test runner.
- Phase 0 architecture notes and Phase 1 checklist.

> This is the Phase 1 foundation, not the completed Project Vault application. MongoDB, PIN authentication, private file uploads, project CRUD, folders and the final approved UI are intentionally scheduled for later phases.

## Requirements

- Node.js 26.x
- npm 11.x recommended
- Git
- Windows PowerShell 5.1 or newer

## Install on Windows

1. Extract the ZIP so the project folder is `K:\ProjectVault`.
2. Open PowerShell and run:

```powershell
Set-Location K:\ProjectVault
Copy-Item .env.example .env
npm install
npm run check
npm test
```

3. Start the local server:

```powershell
npm run dev
```

4. Open these URLs:

- App: http://localhost:3000
- API health: http://localhost:3000/api/health
- Vercel health: http://localhost:3000/healthz

Stop the server with `Ctrl+C`.

## Initialize Git

After verifying the project locally:

```powershell
git init
git add .
git commit -m "Initialize Project Vault Phase 1 foundation"
```

To connect an existing GitHub repository, add its remote only after creating the repository on GitHub:

```powershell
git remote add origin https://github.com/YOUR-USERNAME/ProjectVault.git
git branch -M main
git push -u origin main
```

Replace the placeholder with your actual GitHub repository URL. Do not commit `.env`.

## Vercel notes

Vercel detects the Express app at `src/index.js`. Static assets are placed under `public/`. The Vercel function entry point exports the Express app and does not call `listen()`; local development uses the separate `src/server.js` listener.

Deploy only after local tests pass and the repository is pushed to GitHub. Configure environment variables in Vercel when the relevant phases introduce them.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start local development with Node watch mode |
| `npm start` | Start the local server |
| `npm run check` | Check the Node.js/npm environment |
| `npm test` | Run automated health-route tests |

## Security notes

- `.env` is ignored by Git.
- Do not put secrets in frontend files.
- Do not commit database URIs, PIN values, session secrets or Blob tokens.
- No real authentication or database connection is enabled in Phase 1.

## Phase status

See `docs/PHASE-1-CHECKLIST.md`. Checks must be executed on the target Windows machine before this phase is marked complete.
