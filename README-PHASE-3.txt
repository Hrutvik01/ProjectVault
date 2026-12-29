PROJECT VAULT — PHASE 3 ZIP

This is an overlay ZIP. Extract its contents into your existing project folder:
K:\ProjectVault-Phase-1\ProjectVault

It adds PIN authentication, persistent MongoDB-backed sessions, CSRF protection,
login/logout/change-PIN endpoints, a login page, and tests. It does not add the
final dashboard, project CRUD, folders UI, or resource management yet.

IMPORTANT BEFORE DEPLOYMENT:
1. Run npm install and npm test.
2. Generate SESSION_SECRET and INITIAL_PIN_HASH using the included npm scripts.
3. Add both as Sensitive Production environment variables in the Project Vault
   Vercel project. Do not put them in GitHub or send them in chat.
4. MONGODB_URI must already be set in Vercel Production.
5. Only then commit and push the Phase 3 code.

After the first successful PIN login, remove INITIAL_PIN_HASH from Vercel and
redeploy. The active PIN hash remains in MongoDB.
