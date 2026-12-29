# Changelog

## Phase 2 — MongoDB Atlas integration

- Added Mongoose 9 as the ODM dependency.
- Added a cached server-side MongoDB connection with configurable pool and timeout settings.
- Added Project, Folder, Resource and WorkspaceSettings models.
- Added database health endpoint at `/api/health/database`.
- Added explicit model index creation command (`npm run db:indexes`).
- Added schema, database-health and security validation tests.
- Documented least-privilege Atlas setup and local verification.

## Phase 1 — Project foundation

- Added Express 5 foundation and Vercel-compatible entry point.
- Added local frontend serving and API health endpoints.
- Added environment checks, base documentation and initial tests.
