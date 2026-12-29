import 'dotenv/config';
import mongoose from 'mongoose';

const READY_STATES = Object.freeze({
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
});

const cache = globalThis.__projectVaultMongoCache ?? {
  connectionPromise: null
};

globalThis.__projectVaultMongoCache = cache;

mongoose.set('bufferCommands', false);

export class DatabaseConfigurationError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'DatabaseConfigurationError';
    this.code = code;
  }
}

function readPositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function getMongoUri() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    throw new DatabaseConfigurationError(
      'MONGODB_URI is not configured.',
      'MONGODB_URI_MISSING'
    );
  }

  if (!/^mongodb(?:\+srv)?:\/\//i.test(uri)) {
    throw new DatabaseConfigurationError(
      'MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme.',
      'MONGODB_URI_INVALID'
    );
  }

  return uri;
}

/**
 * Reuses one Mongoose connection per Node.js process / warm Vercel instance.
 * The URI is read only on the server and is never returned to the caller.
 */
export async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const uri = getMongoUri();

  if (!cache.connectionPromise) {
    cache.connectionPromise = mongoose.connect(uri, {
      appName: 'ProjectVault',
      bufferCommands: false,
      serverSelectionTimeoutMS: readPositiveInteger(
        process.env.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
        10000
      ),
      maxPoolSize: readPositiveInteger(process.env.MONGODB_MAX_POOL_SIZE, 10),
      minPoolSize: 0,
      autoIndex: process.env.NODE_ENV !== 'production'
    }).then(() => mongoose.connection).catch((error) => {
      cache.connectionPromise = null;
      throw error;
    });
  }

  await cache.connectionPromise;
  return mongoose.connection;
}

export function getDatabaseStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    status: READY_STATES[readyState] ?? 'unknown',
    connected: readyState === 1,
    readyState
  };
}

export async function disconnectFromDatabase() {
  cache.connectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

// Log only state changes, never connection strings or credentials.
mongoose.connection.on('disconnected', () => {
  if (process.env.NODE_ENV !== 'test') {
    console.warn('[Project Vault] MongoDB connection disconnected.');
  }
});
