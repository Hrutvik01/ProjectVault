import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoSessionStore } from '../src/security/mongo-session-store.js';

function makeCollection() {
  const documents = new Map();
  return {
    documents,
    async updateOne(filter, update) {
      const previous = documents.get(filter._id) || { _id: filter._id };
      documents.set(filter._id, { ...previous, ...update.$set });
      return { acknowledged: true };
    },
    async findOne(filter) {
      const found = documents.get(filter._id);
      if (!found) return null;
      if (filter.expires?.$gt && found.expires <= filter.expires.$gt) return null;
      return { ...found };
    },
    async deleteOne(filter) {
      const deletedCount = documents.delete(filter._id) ? 1 : 0;
      return { deletedCount };
    },
    async deleteMany() {
      const deletedCount = documents.size;
      documents.clear();
      return { deletedCount };
    },
    async countDocuments(filter) {
      return [...documents.values()].filter((entry) => entry.expires > filter.expires.$gt).length;
    },
    find(filter) {
      return {
        async toArray() {
          return [...documents.values()].filter((entry) => entry.expires > filter.expires.$gt);
        }
      };
    }
  };
}

function callStore(store, method, ...args) {
  return new Promise((resolve, reject) => {
    store[method](...args, (error, value) => error ? reject(error) : resolve(value));
  });
}

test('Mongo session store encrypts payloads and reads them back', async () => {
  const collection = makeCollection();
  const store = new MongoSessionStore({
    secret: 'test-session-secret-with-at-least-32-characters',
    ttlMs: 60_000,
    collectionProvider: async () => collection
  });
  const session = { authenticated: true, user: 'owner', cookie: { maxAge: 60_000 } };

  await callStore(store, 'set', 'session-1', session);
  const saved = collection.documents.get('session-1');
  assert.ok(saved.payload);
  assert.ok(saved.iv);
  assert.ok(saved.tag);
  assert.equal(JSON.stringify(saved).includes('authenticated'), false);

  const loaded = await callStore(store, 'get', 'session-1');
  assert.deepEqual(loaded, session);
});

test('Mongo session store supports touch, length, destroy and clear', async () => {
  const collection = makeCollection();
  const store = new MongoSessionStore({
    secret: 'test-session-secret-with-at-least-32-characters',
    ttlMs: 60_000,
    collectionProvider: async () => collection
  });

  await callStore(store, 'set', 'session-a', { ok: true, cookie: { maxAge: 60_000 } });
  await callStore(store, 'set', 'session-b', { ok: true, cookie: { maxAge: 60_000 } });
  assert.equal(await callStore(store, 'length'), 2);
  await callStore(store, 'touch', 'session-a', { cookie: { maxAge: 120_000 } });
  assert.ok(collection.documents.get('session-a').expires.getTime() > Date.now());
  await callStore(store, 'destroy', 'session-a');
  assert.equal(await callStore(store, 'length'), 1);
  await callStore(store, 'clear');
  assert.equal(await callStore(store, 'length'), 0);
});

test('Mongo session store rejects payloads modified without a valid authentication tag', async () => {
  const collection = makeCollection();
  const store = new MongoSessionStore({
    secret: 'test-session-secret-with-at-least-32-characters',
    ttlMs: 60_000,
    collectionProvider: async () => collection
  });
  await callStore(store, 'set', 'session-tamper', { authenticated: true, cookie: { maxAge: 60_000 } });
  collection.documents.get('session-tamper').payload = Buffer.from('tampered').toString('base64');
  await assert.rejects(callStore(store, 'get', 'session-tamper'));
});
