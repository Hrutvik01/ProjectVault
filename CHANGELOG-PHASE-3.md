# Phase 3 changes

- Added single-owner PIN authentication with scrypt hashing.
- Added one-time bootstrap of the initial PIN hash into MongoDB.
- Added encrypted MongoDB-backed sessions with TTL expiry.
- Added session rotation after unlock and invalidation after PIN changes.
- Added progressive persistent lockout after repeated failed PIN attempts.
- Added session-bound CSRF tokens and Origin validation for state-changing requests.
- Added public login and protected workspace page routing.
- Added logout and Change PIN endpoints.
- Added PIN hash and session-secret generation scripts.
- Added authentication, CSRF, middleware and Mongo session store tests.
