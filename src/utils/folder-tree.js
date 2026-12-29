export function createFolderMovePlan({ folderId, currentAncestorIds = [], destinationParent = null }) {
  const destinationParentId = destinationParent ? String(destinationParent._id) : null;
  const destinationAncestors = destinationParent?.ancestorIds || [];
  if (destinationParent && (
    destinationParentId === String(folderId) ||
    destinationAncestors.some((id) => String(id) === String(folderId))
  )) {
    const error = new Error('A folder cannot be moved inside itself or one of its descendants.');
    error.code = 'FOLDER_MOVE_CYCLE';
    throw error;
  }
  return {
    parentFolderId: destinationParent?._id ?? null,
    nextAncestorIds: destinationParent ? [...destinationAncestors, destinationParent._id] : [],
    oldPrefixLength: currentAncestorIds.length + 1
  };
}

export function rewriteDescendantAncestorIds({ folderId, descendantAncestorIds, movePlan }) {
  const ancestors = descendantAncestorIds || [];
  const prefixLength = movePlan.oldPrefixLength;
  if (ancestors.length < prefixLength || String(ancestors[prefixLength - 1]) !== String(folderId)) {
    throw new Error('The descendant folder path is inconsistent with its parent.');
  }
  return [...movePlan.nextAncestorIds, folderId, ...ancestors.slice(prefixLength)];
}
