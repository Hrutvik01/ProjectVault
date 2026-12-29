# Project Vault — Architecture Decisions

## Product
A private, single-owner project and knowledge management workspace.

## Approved visual rules
- No traditional sidebar.
- Floating bottom navigation: Projects, Favorites, Search, Settings.
- Numbered project cards with a narrow colored strip on the right.
- Large project workspace modal with six categories: Documents, Images, Links, AI Chats, Archives, Notes.
- Light and dark themes.
- No Recently Added or Quick Access sections.
- No automatic folder templates.

## Technology
- Frontend: HTML5, CSS3, Vanilla JavaScript ES Modules, Fetch API.
- Backend: Node.js 26.x, Express 5, REST APIs.
- Database: MongoDB Atlas with Mongoose (Phase 2).
- File storage: private Vercel Blob (later phases).
- Deployment: GitHub and Vercel.

## Data ownership
MongoDB stores project, folder, resource metadata, notes, settings, security state and sessions. Private Blob storage stores file contents. Actual uploaded files are not stored as Base64 in MongoDB.

## Core data relationships
- Project is the top-level workspace folder.
- Folder references a project and optionally a parent folder.
- Resource references a project and optionally a folder.
- Resource types: DOCUMENT, IMAGE, LINK, AI_CHAT, ARCHIVE, NOTE.
- Workspace settings and security state are single-owner records.

## Security principles
- Private PIN gate; no public registration.
- Store a PIN hash, never a plaintext PIN.
- Persistent server-side sessions, HTTP-only cookies, CSRF protection and rate limiting.
- All resource and file access is authorized server-side.
- Browser code never receives Blob read/write credentials.

## Deployment architecture
Vercel detects the Express application from `src/index.js`. Static frontend files live in `public/`. Local development runs `src/server.js`; Vercel imports the app and manages the function lifecycle.

## Current scope boundary
Phase 1 establishes the project foundation, health routes, environment configuration and tests only. Database, authentication, file storage and feature modules are implemented in their scheduled phases.
