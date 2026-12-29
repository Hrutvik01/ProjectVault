import session from 'express-session';
import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes
} from 'node:crypto';
import { connectToDatabase } from '../database/connection.js';

const COLLECTION_NAME = 'sessions';
const INDEX_NAME = 'sessions_expires_ttl';

let collectionPromise;

async function getSessionsCollection() {
  const connection = await connectToDatabase();
  if (!collectionPromise) {
    collectionPromise = connection.db.collection(COLLECTION_NAME)
      .createIndex({ expires: 1 }, { expireAfterSeconds: 0, name: INDEX_NAME })
      .then(() => connection.db.collection(COLLECTION_NAME))
      .catch((error) => {
        collectionPromise = undefined;
        throw error;
      });
  }
  return collectionPromise;
}

function deriveEncryptionKey(secret) {
  return createHash('sha256').update(secret, 'utf8').digest();
}

function encryptSession(sessionId, payload, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(sessionId, 'utf8'));
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final()
  ]);
  return {
    payload: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64')
  };
}

function decryptSession(sessionId, record, key) {
  const decipher = createDecipheriv(
    'aes-256-gcm',
    key,
    Buffer.from(record.iv, 'base64')
  );
  decipher.setAAD(Buffer.from(sessionId, 'utf8'));
  decipher.setAuthTag(Buffer.from(record.tag, 'base64'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(record.payload, 'base64')),
    decipher.final()
  ]).toString('utf8');
  return JSON.parse(plaintext);
}

function getExpiry(sessionData, fallbackTtlMs) {
  const explicitExpiry = sessionData?.cookie?.expires;
  if (explicitExpiry) {
    const parsed = new Date(explicitExpiry);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  const maxAge = Number(sessionData?.cookie?.maxAge);
  return new Date(Date.now() + (Number.isFinite(maxAge) && maxAge > 0 ? maxAge : fallbackTtlMs));
}

/**
 * MongoDB-backed Express session store using the existing Mongoose MongoClient.
 * Session payloads are AES-256-GCM encrypted at rest and expire via a TTL index.
 */
export class MongoSessionStore extends session.Store {
  constructor({ secret, ttlMs, collectionProvider = getSessionsCollection }) {
    super();
    if (typeof secret !== 'string' || secret.length < 32) {
      throw new TypeError('A session encryption secret of at least 32 characters is required.');
    }
    this.key = deriveEncryptionKey(secret);
    this.ttlMs = ttlMs;
    this.collectionProvider = collectionProvider;
  }

  get(sid, callback) {
    this._get(sid).then((value) => callback(null, value)).catch(callback);
  }

  async _get(sid) {
    const collection = await this.collectionProvider();
    const now = new Date();
    const document = await collection.findOne({ _id: sid, expires: { $gt: now } });
    if (!document) return null;
    return decryptSession(sid, document, this.key);
  }

  set(sid, sessionData, callback) {
    this._set(sid, sessionData).then(() => callback?.(null)).catch((error) => callback?.(error));
  }

  async _set(sid, sessionData) {
    const collection = await this.collectionProvider();
    const encrypted = encryptSession(sid, sessionData, this.key);
    const expires = getExpiry(sessionData, this.ttlMs);
    await collection.updateOne(
      { _id: sid },
      { $set: { ...encrypted, expires } },
      { upsert: true }
    );
  }

  touch(sid, sessionData, callback) {
    this._touch(sid, sessionData).then(() => callback?.(null)).catch((error) => callback?.(error));
  }

  async _touch(sid, sessionData) {
    const collection = await this.collectionProvider();
    const expires = getExpiry(sessionData, this.ttlMs);
    await collection.updateOne({ _id: sid }, { $set: { expires } });
  }

  destroy(sid, callback) {
    this._destroy(sid).then(() => callback?.(null)).catch((error) => callback?.(error));
  }

  async _destroy(sid) {
    const collection = await this.collectionProvider();
    await collection.deleteOne({ _id: sid });
  }

  clear(callback) {
    this._clear().then(() => callback?.(null)).catch((error) => callback?.(error));
  }

  async _clear() {
    const collection = await this.collectionProvider();
    await collection.deleteMany({});
  }

  length(callback) {
    this._length().then((count) => callback(null, count)).catch(callback);
  }

  async _length() {
    const collection = await this.collectionProvider();
    return collection.countDocuments({ expires: { $gt: new Date() } });
  }

  all(callback) {
    this._all().then((sessions) => callback(null, sessions)).catch(callback);
  }

  async _all() {
    const collection = await this.collectionProvider();
    const records = await collection.find({ expires: { $gt: new Date() } }).toArray();
    return records.map((record) => decryptSession(record._id, record, this.key));
  }
}
