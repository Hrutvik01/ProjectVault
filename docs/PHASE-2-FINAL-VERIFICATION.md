# Phase 2 — Final verification

## Current production status

The deployed `/api/health/database` endpoint has been verified to return `connected` for `projectVaultDB`. This proves the Production deployment can reach Atlas. It does not prove that the model indexes have been created.

## Provision the indexes using the Production environment securely

The local `.env` file is not required. Use the Vercel CLI to pass Production environment variables directly to the index script without writing the MongoDB URI to a local file.

From PowerShell at the repository root:

```powershell
npx vercel@latest link --yes --scope hrutvikp29-4021 --project project-vault
npx vercel@latest env run -e production -- npm run db:indexes
```

During `vercel link`, verify the selected team is `hrutvikp29-4021` and the selected project is `project-vault`, not LinkVault. The Vercel CLI may prompt you to log in first.

The `.vercel` directory is ignored by Git. The command `vercel env run` injects Production environment variables into the child process without writing them into a `.env` file.

Expected index script output:

```text
Indexes ready: projects (Project)
Indexes ready: folders (Folder)
Indexes ready: resources (Resource)
Indexes ready: workspacesettings (WorkspaceSettings)
Project Vault database indexes created successfully.
```

## Confirm indexes in MongoDB Atlas

In Atlas, open the `projectvaultDB` database and inspect the Indexes tab for:

- `projects`
- `folders`
- `resources`
- `workspacesettings`

Each collection must include MongoDB's default `_id_` index and the additional indexes declared in its Mongoose schema.

## Final local checks and Git commit

```powershell
npm run check
npm test
git check-ignore .env
git ls-files .env
git status
```

The last `git ls-files .env` command should print nothing. Do not commit `.env` or any URI/password.

If all checks pass, commit and push:

```powershell
git add -A
git status
git commit -m "Complete Phase 2 MongoDB Atlas integration"
git push
```

## Phase 2 completion criteria

Phase 2 is complete only after:

1. Production `/api/health/database` reports `connected` for `projectVaultDB`.
2. `npm run db:indexes` completes successfully using the intended Project Vault Production configuration.
3. The four expected collections and their schema indexes are visible in Atlas.
4. `npm run check` passes.
5. `npm test` passes.
6. `.env` remains untracked and uncommitted.
7. Verified changes are committed and pushed to GitHub.
