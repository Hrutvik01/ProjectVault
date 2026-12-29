# Phase 2 — MongoDB Atlas Integration

## Scope

This phase adds the persistence foundation only. It does not yet add project CRUD endpoints, folders UI, resource CRUD, PIN authentication, or uploads.

## Collections and models

| Mongoose model | Collection | Responsibility |
|---|---|---|
| `Project` | `projects` | Top-level project workspace metadata |
| `Folder` | `folders` | Nested project folders and ancestor references |
| `Resource` | `resources` | Documents, images, links, AI chats, archives and notes metadata |
| `WorkspaceSettings` | `workspacesettings` | Persistent workspace appearance settings |

MongoDB ObjectIds are used for references. Project-root resources use `folderId: null`; project-root folders use `parentFolderId: null`. Resource file records contain metadata and provider path references only, never Base64 file contents.

## Connection behavior

- `MONGODB_URI` is read only by server-side code.
- One cached Mongoose connection promise is reused in a warm Node.js/Vercel instance.
- Mongoose command buffering is disabled so an unconnected database does not make model calls wait silently.
- Default server selection timeout is 10 seconds; it can be changed through `MONGODB_SERVER_SELECTION_TIMEOUT_MS`.
- Default maximum pool size is 10; it can be changed through `MONGODB_MAX_POOL_SIZE`.
- Automatic schema index creation is enabled outside production and disabled in production. Production index creation is explicit through `npm run db:indexes`.
- Health responses never include the connection URI, username, password or raw driver error.

## Configure MongoDB Atlas for local development

1. Open the Atlas project that owns the cluster.
2. Under **Database & Network Access**, create a database user for Project Vault. Grant only `readWrite` on the `projectVaultDB` database.
3. Under **Network Access / IP Access List**, add your current public IP address for local development. Do not use `0.0.0.0/0` as a shortcut.
4. Open the cluster's **Connect** dialog, select **Drivers**, choose Node.js, and copy the Atlas-provided connection string.
5. Replace the username and password placeholders. Percent-encode special characters in the database user's password before placing it in a URI.
6. Select the database name `projectVaultDB` in the URI path. Keep the Atlas-provided query options.
7. Open the local `.env` file and set `MONGODB_URI` there. Never place the URI in browser JavaScript, README examples, Git commits, screenshots or chat messages.

Example shape only — do not copy the placeholders literally:

```dotenv
MONGODB_URI=mongodb+srv://<database-user>:<url-encoded-password>@<cluster-host>/projectVaultDB?retryWrites=true&w=majority&appName=ProjectVault
MONGODB_SERVER_SELECTION_TIMEOUT_MS=10000
MONGODB_MAX_POOL_SIZE=10
```

If the password contains reserved URI characters, encode them (for example `@` as `%40`). Do not paste a real connection string into this documentation.

## Install and verify on Windows PowerShell

Run these commands from the existing local project directory:

```powershell
Set-Location K:\ProjectVault-Phase-1\ProjectVault
npm install
npm run check
npm test
```

`npm install` adds Mongoose and refreshes the existing `package-lock.json` to match `package.json`.

Start the server in one PowerShell window:

```powershell
npm run dev
```

In a second PowerShell window, test the database health endpoint:

```powershell
Invoke-RestMethod http://localhost:3000/api/health/database
```

Expected success shape:

```json
{
  "success": true,
  "data": {
    "status": "connected",
    "database": "projectVaultDB"
  },
  "message": "MongoDB connection is healthy."
}
```

If `MONGODB_URI` is not configured, the endpoint returns HTTP 503 with `DATABASE_NOT_CONFIGURED`. If Atlas cannot be reached, it returns HTTP 503 with `DATABASE_UNAVAILABLE`. The endpoint intentionally does not expose credentials or driver details.

## Create indexes

After a successful connection, run:

```powershell
npm run db:indexes
```

This explicitly creates the indexes declared by the four models. It is safe to rerun.

## Tests

The automated test suite checks:

- Existing API health endpoints.
- Safe database-health behavior when no URI is configured.
- Project, folder, resource and settings schema defaults and validation.
- Rejection of unsafe `javascript:` link schemes.
- Required Blob metadata for a resource marked `READY`.
- Presence of the expected model indexes.

These tests do not prove Atlas connectivity. The live `/api/health/database` check does that only after a real URI and Atlas network access are configured.

## Phase 2 completion gate

Phase 2 is complete only after, on the user's machine:

1. `npm install` succeeds and refreshes the lockfile.
2. `npm run check` passes.
3. `npm test` passes.
4. `/api/health/database` reports `connected` against the intended Atlas database.
5. `npm run db:indexes` completes successfully.
6. Git status is reviewed and the verified Phase 2 changes are committed.

Do not commit `.env` or share its contents.

## Reference integrity boundary

Mongoose `ref` fields describe document relationships and support model population; they are not MongoDB foreign-key constraints. The Phase 2 schemas validate required IDs and field shapes. Service-layer checks that prove a referenced project/folder exists, belongs to the same project, and is not deleted will be added with project and folder operations in the later CRUD phases. Circular-parent prevention is implemented with the folder movement workflow, not by a schema validator alone.
