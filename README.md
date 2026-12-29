# Project Vault

**Every Project. Every Resource. One Workspace.**

Project Vault is a private, single-owner project and knowledge management workspace.

## Current implementation

### Phase 1 foundation
- Express 5 application using ES Modules.
- Vercel-compatible Express entry point at `src/index.js`.
- Local development server at `src/server.js`.
- Static frontend foundation in `public/`.
- Helmet security headers and bounded JSON request parsing.
- API health routes and centralized 404/error handling.
- Environment example and Git ignore rules.

### Phase 2 — MongoDB Atlas integration
- Mongoose 9 connection module with warm-instance connection reuse.
- Project, Folder, Resource and WorkspaceSettings models.
- Schema validation, references, timestamps and indexes.
- Cross-document ownership and folder-cycle checks remain assigned to the later CRUD service phases.
- Database health endpoint at `/api/health/database`.
- Explicit index creation command: `npm run db:indexes`.
- No fake project records or automatic seed data.

> Project CRUD APIs, nested folder operations, PIN authentication, file uploads, Blob downloads and the approved final UI remain scheduled for their later phases.

## Requirements

- Node.js 26.x
- npm 11.x recommended
- Git
- MongoDB Atlas cluster and a least-privilege database user for live database verification
- Windows PowerShell 5.1 or newer

## Install or update on Windows

Extract the Phase 2 ZIP so its `ProjectVault` folder merges into your existing project directory. Then:

```powershell
Set-Location K:\ProjectVault-Phase-1\ProjectVault
npm install
npm run check
npm test
```

`npm install` installs Mongoose and refreshes `package-lock.json` to match the updated `package.json`.

## Configure MongoDB Atlas

1. Create a dedicated Atlas database user with `readWrite` access to `projectVaultDB` only.
2. Add your current public IP address to the Atlas project's IP Access List for local development.
3. In the Atlas cluster's **Connect → Drivers** flow, copy the Node.js connection string.
4. Set its database path to `projectVaultDB` and URL-encode special characters in the password.
5. Put the complete URI in the local `.env` file as `MONGODB_URI=...`.
6. Never commit `.env`, expose the URI in frontend code, or paste the URI into chat.

Do not use an all-network `0.0.0.0/0` IP access rule as a shortcut. See the [Phase 2 database guide](docs/PHASE-2-DATABASE.md) for detailed instructions.

## Start locally

```powershell
npm run dev
```

Open:
- Application: http://localhost:3000
- API health: http://localhost:3000/api/health
- Database health: http://localhost:3000/api/health/database
- Vercel health: http://localhost:3000/healthz

The database health route returns HTTP 503 until a valid `MONGODB_URI` and Atlas access are configured. It does not reveal credentials or raw database driver errors.

## Create database indexes

After the live database health endpoint reports `connected`:

```powershell
npm run db:indexes
```

## Git safety

`.env` is excluded by `.gitignore`. Before committing, check:

```powershell
git status --short
git check-ignore .env
```

Never force-add `.env`.

## Deployment notes

Vercel environment variables are configured separately for Local, Preview and Production. Set `MONGODB_URI` only in the server-side Vercel project environment and redeploy after changing it. Plan the production Atlas network access approach before deployment; do not loosen Atlas network access without reviewing the security implications.

## Official documentation

- MongoDB Atlas connection: https://www.mongodb.com/docs/atlas/connect-to-database-deployment/
- MongoDB Atlas IP access list: https://www.mongodb.com/docs/atlas/security/ip-access-list/
- Mongoose connections: https://mongoosejs.com/docs/connections.html
- Mongoose schemas: https://mongoosejs.com/docs/guide.html
- Vercel environment variables: https://vercel.com/docs/environment-variables

## Phase status

- Phase 0: architecture and reference design specified.
- Phase 1: foundation installed, checked, locally served, tested and committed on the development machine.
- Phase 2: MongoDB integration implementation package prepared; live Atlas verification is pending the local configuration steps above.
