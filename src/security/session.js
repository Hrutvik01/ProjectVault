import session from 'express-session';
import { MongoSessionStore } from './mongo-session-store.js';

export const SESSION_COOKIE_NAME = 'projectvault.sid';
export const SESSION_TTL_MS = Math.max(
  1,
  Number.parseInt(process.env.SESSION_TTL_HOURS ?? '8', 10) || 8
) * 60 * 60 * 1000;

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET?.trim();

  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV !== 'production') {
    return 'project-vault-development-session-secret-change-before-production';
  }

  throw new Error('SESSION_SECRET must be configured with at least 32 characters.');
}

export const sessionSecret = getSessionSecret();

export const sessionStore = process.env.NODE_ENV === 'test'
  ? undefined
  : new MongoSessionStore({ secret: sessionSecret, ttlMs: SESSION_TTL_MS });

export function createSessionMiddleware() {
  return session({
    name: SESSION_COOKIE_NAME,
    secret: sessionSecret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    unset: 'destroy',
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_MS
    }
  });
}
