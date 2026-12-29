import mongoose from 'mongoose';
import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import { validateFolderPayload, FOLDER_ID_REGEX } from '../validators/folder-input.js';
import { createFolderMovePlan, rewriteDescendantAncestorIds } from '../utils/folder-tree.js';

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function databaseFailure(res, operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Project Vault] ${operation} failed (${error?.name ?? 'Error'}).`);
  }
  return failure(res, 503, 'FOLDERS_UNAVAILABLE', 'Your folder collection is temporarily unavailable. Please try again.');
}

function isValidId(value) {
  return typeof value === 'string' && FOLDER_ID_REGEX.test(value);
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function folderResponse(folder, childCount = 0) {
  return {
    id: String(folder._id),
    name: folder.name,
    parentFolderId: folder.parentFolderId ? String(folder.parentFolderId) : null,
    childCount,
    createdAt: folder.createdAt || null,
    updatedAt: folder.updatedAt || null
  };
}

async function getActiveProject(projectId) {
  return Project.exists({ _id: projectId, deletedAt: null });
}

async function getActiveParent(projectId, parentFolderId, session = null) {
  if (parentFolderId === null || parentFolderId === undefined) return null;
  let query = Folder.findOne({ _id: parentFolderId, projectId, deletedAt: null });
  if (session) query = query.session(session);
  return query.select('_id name ancestorIds parentFolderId');
}

async function hasDuplicateSibling(projectId, parentFolderId, name, excludeId = null, session = null) {
  const filter = {
    projectId,
    parentFolderId: parentFolderId ?? null,
    deletedAt: null,
    name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' }
  };
  if (excludeId) filter._id = { $ne: excludeId };
  let query = Folder.exists(filter);
  if (session) query = query.session(session);
  return query;
}

function invalidProjectId(res) {
  return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
}

function invalidFolderId(res) {
  return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
}

function validationFailure(res, errors) {
  return failure(res, 400, 'FOLDER_VALIDATION_FAILED',
    errors._form || Object.values(errors)[0] || 'Check the folder details and try again.',
    { fields: errors });
}

async function loadChildCounts(projectId) {
  const rows = await Folder.aggregate([
    { $match: { projectId: new mongoose.Types.ObjectId(projectId), deletedAt: null } },
    { $group: { _id: '$parentFolderId', count: { $sum: 1 } } }
  ]);
  return new Map(rows.map((row) => [row._id ? String(row._id) : 'root', row.count]));
}

export async function listFolders(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId)) return invalidProjectId(res);

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const childCounts = await loadChildCounts(projectId);
    const totalFolders = await Folder.countDocuments({ projectId, deletedAt: null });

    if (req.query.view === 'tree') {
      const allFolders = await Folder.find({ projectId, deletedAt: null })
        .select('name parentFolderId ancestorIds createdAt updatedAt')
        .sort({ name: 1, createdAt: 1 })
        .lean();
      const byId = new Map(allFolders.map((folder) => [String(folder._id), folder]));
      const folders = allFolders.map((folder) => {
        const pathIds = [...(folder.ancestorIds || []), folder._id];
        const path = pathIds.map((id) => byId.get(String(id))?.name).filter(Boolean).join(' / ');
        return {
          ...folderResponse(folder, childCounts.get(String(folder._id)) || 0),
          ancestorIds: (folder.ancestorIds || []).map(String),
          path
        };
      });
      return res.status(200).json({ success: true, data: { folders, totalFolders } });
    }

    const requestedParent = req.query.parentFolderId;
    let parentFolderId = null;
    let currentFolder = null;
    let breadcrumbs = [];

    if (requestedParent && requestedParent !== 'root') {
      if (!isValidId(String(requestedParent))) {
        return failure(res, 400, 'INVALID_PARENT_FOLDER_ID', 'The parent folder identifier is not valid.');
      }
      currentFolder = await getActiveParent(projectId, String(requestedParent));
      if (!currentFolder) {
        return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is no longer available.');
      }
      parentFolderId = currentFolder._id;
      const breadcrumbIds = [...(currentFolder.ancestorIds || []), currentFolder._id];
      const ancestors = await Folder.find({
        _id: { $in: breadcrumbIds }, projectId, deletedAt: null
      }).select('_id name').lean();
      const ancestorMap = new Map(ancestors.map((item) => [String(item._id), item]));
      breadcrumbs = breadcrumbIds.map((id) => ancestorMap.get(String(id)))
        .filter(Boolean).map((item) => ({ id: String(item._id), name: item.name }));
    }

    const folders = await Folder.find({ projectId, parentFolderId, deletedAt: null })
      .select('name parentFolderId createdAt updatedAt')
      .sort({ name: 1, createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      data: {
        folders: folders.map((folder) => folderResponse(folder, childCounts.get(String(folder._id)) || 0)),
        currentFolder: currentFolder ? { id: String(currentFolder._id), name: currentFolder.name } : null,
        breadcrumbs,
        parentFolderId: parentFolderId ? String(parentFolderId) : null,
        totalFolders
      }
    });
  } catch (error) {
    return databaseFailure(res, 'Folder list', error);
  }
}

export async function createFolder(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId)) return invalidProjectId(res);
  const validation = validateFolderPayload(req.body);
  if (!validation.valid) return validationFailure(res, validation.errors);

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const parent = await getActiveParent(projectId, validation.values.parentFolderId);
    if (validation.values.parentFolderId && !parent) {
      return failure(res, 404, 'PARENT_FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }

    if (await hasDuplicateSibling(projectId, parent?._id ?? null, validation.values.name)) {
      return failure(res, 409, 'FOLDER_NAME_EXISTS', 'A folder with this name already exists at this level.');
    }

    const folder = await Folder.create({
      projectId,
      name: validation.values.name,
      parentFolderId: parent?._id ?? null,
      ancestorIds: parent ? [...parent.ancestorIds, parent._id] : []
    });

    return res.status(201).json({
      success: true,
      data: { folder: folderResponse(folder) },
      message: 'Folder created successfully.'
    });
  } catch (error) {
    if (error?.code === 11000) {
      return failure(res, 409, 'FOLDER_CONFLICT', 'A folder with this name already exists at this level.');
    }
    return databaseFailure(res, 'Folder creation', error);
  }
}

export async function updateFolder(req, res) {
  const projectId = String(req.params.projectId || '');
  const folderId = String(req.params.folderId || '');
  if (!isValidId(projectId)) return invalidProjectId(res);
  if (!isValidId(folderId)) return invalidFolderId(res);
  const validation = validateFolderPayload(req.body, { partial: true });
  if (!validation.valid) return validationFailure(res, validation.errors);

  let session;
  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    session = await mongoose.startSession();
    let savedFolder = null;
    await session.withTransaction(async () => {
      const folder = await Folder.findOne({ _id: folderId, projectId, deletedAt: null }).session(session);
      if (!folder) {
        const error = new Error('FOLDER_NOT_FOUND');
        error.code = 'FOLDER_NOT_FOUND';
        throw error;
      }

      const destinationParentId = Object.hasOwn(validation.values, 'parentFolderId')
        ? validation.values.parentFolderId
        : (folder.parentFolderId ? String(folder.parentFolderId) : null);
      const destinationParent = await getActiveParent(projectId, destinationParentId, session);
      if (destinationParentId && !destinationParent) {
        const error = new Error('PARENT_FOLDER_NOT_FOUND');
        error.code = 'PARENT_FOLDER_NOT_FOUND';
        throw error;
      }

      const movePlan = createFolderMovePlan({
        folderId: folder._id,
        currentAncestorIds: folder.ancestorIds,
        destinationParent
      });
      const nextName = validation.values.name ?? folder.name;
      const nextParentId = movePlan.parentFolderId;
      const parentChanged = String(folder.parentFolderId || '') !== String(nextParentId || '');
      const nameChanged = nextName !== folder.name;
      if ((parentChanged || nameChanged) && await hasDuplicateSibling(projectId, nextParentId, nextName, folder._id, session)) {
        const error = new Error('FOLDER_NAME_EXISTS');
        error.code = 'FOLDER_NAME_EXISTS';
        throw error;
      }

      if (parentChanged) {
        const descendants = await Folder.find({
          projectId, ancestorIds: folder._id, deletedAt: null
        }).select('_id ancestorIds').session(session).lean();

        folder.parentFolderId = nextParentId;
        folder.ancestorIds = movePlan.nextAncestorIds;
        if (nameChanged) folder.name = nextName;
        await folder.save({ session });

        if (descendants.length) {
          const operations = descendants.map((descendant) => ({
            updateOne: {
              filter: { _id: descendant._id, projectId, deletedAt: null },
              update: {
                $set: {
                  ancestorIds: rewriteDescendantAncestorIds({
                    folderId: folder._id,
                    descendantAncestorIds: descendant.ancestorIds,
                    movePlan
                  })
                }
              }
            }
          }));
          await Folder.bulkWrite(operations, { session, ordered: true });
        }
      } else if (nameChanged) {
        folder.name = nextName;
        await folder.save({ session });
      }

      savedFolder = folder;
    });

    return res.status(200).json({
      success: true,
      data: { folder: folderResponse(savedFolder) },
      message: 'Folder updated successfully.'
    });
  } catch (error) {
    if (error?.code === 'FOLDER_NOT_FOUND') {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is no longer available.');
    }
    if (error?.code === 'PARENT_FOLDER_NOT_FOUND') {
      return failure(res, 404, 'PARENT_FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }
    if (error?.code === 'FOLDER_MOVE_CYCLE') {
      return failure(res, 409, 'FOLDER_MOVE_CYCLE', 'A folder cannot be moved inside itself or one of its descendants.');
    }
    if (error?.code === 'FOLDER_NAME_EXISTS' || error?.code === 11000) {
      return failure(res, 409, 'FOLDER_NAME_EXISTS', 'A folder with this name already exists at the destination.');
    }
    return databaseFailure(res, 'Folder update', error);
  } finally {
    await session?.endSession();
  }
}

export async function deleteFolder(req, res) {
  const projectId = String(req.params.projectId || '');
  const folderId = String(req.params.folderId || '');
  if (!isValidId(projectId)) return invalidProjectId(res);
  if (!isValidId(folderId)) return invalidFolderId(res);

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const folder = await Folder.findOne({ _id: folderId, projectId, deletedAt: null });
    if (!folder) return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is no longer available.');

    const [hasChildren, hasResources] = await Promise.all([
      Folder.exists({ projectId, parentFolderId: folder._id, deletedAt: null }),
      Resource.exists({ projectId, folderId: folder._id, deletedAt: null })
    ]);
    if (hasChildren || hasResources) {
      return failure(res, 409, 'FOLDER_NOT_EMPTY', 'Move or remove this folder’s contents before deleting it. Only empty folders can be moved to deleted.');
    }

    folder.deletedAt = new Date();
    await folder.save();
    return res.status(200).json({
      success: true,
      data: { id: String(folder._id), deletedAt: folder.deletedAt },
      message: 'Empty folder moved out of the active workspace.'
    });
  } catch (error) {
    return databaseFailure(res, 'Folder deletion', error);
  }
}
