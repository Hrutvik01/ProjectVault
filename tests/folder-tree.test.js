import test from 'node:test';
import assert from 'node:assert/strict';
import { createFolderMovePlan, rewriteDescendantAncestorIds } from '../src/utils/folder-tree.js';

const id = (value) => value.padEnd(24, '0').slice(0, 24);

test('moving a root folder under a parent builds the correct ancestor chain', () => {
  const parentId = id('a');
  const plan = createFolderMovePlan({
    folderId: id('b'), currentAncestorIds: [],
    destinationParent: { _id: parentId, ancestorIds: [] }
  });
  assert.deepEqual(plan.nextAncestorIds, [parentId]);
  assert.equal(plan.parentFolderId, parentId);
  assert.equal(plan.oldPrefixLength, 1);
});

test('moving a nested folder to project root clears its ancestor chain', () => {
  const plan = createFolderMovePlan({ folderId: id('c'), currentAncestorIds: [id('a'), id('b')] });
  assert.deepEqual(plan.nextAncestorIds, []);
  assert.equal(plan.parentFolderId, null);
  assert.equal(plan.oldPrefixLength, 3);
});

test('moving a folder rewrites descendant paths but preserves the suffix below it', () => {
  const parentId = id('x');
  const movingId = id('b');
  const childId = id('c');
  const plan = createFolderMovePlan({
    folderId: movingId, currentAncestorIds: [id('a')],
    destinationParent: { _id: parentId, ancestorIds: [id('z')] }
  });
  const result = rewriteDescendantAncestorIds({
    folderId: movingId,
    descendantAncestorIds: [id('a'), movingId, childId],
    movePlan: plan
  });
  assert.deepEqual(result, [id('z'), parentId, movingId, childId]);
});

test('a folder cannot be moved inside itself', () => {
  assert.throws(() => createFolderMovePlan({
    folderId: id('a'), currentAncestorIds: [],
    destinationParent: { _id: id('a'), ancestorIds: [] }
  }), (error) => error.code === 'FOLDER_MOVE_CYCLE');
});

test('a folder cannot be moved inside one of its descendants', () => {
  assert.throws(() => createFolderMovePlan({
    folderId: id('a'), currentAncestorIds: [],
    destinationParent: { _id: id('c'), ancestorIds: [id('a'), id('b')] }
  }), (error) => error.code === 'FOLDER_MOVE_CYCLE');
});
