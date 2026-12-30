import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource, WorkspaceSecurity, WorkspaceSettings } from '../models/index.js';

const PRIMARY_KEY = 'primary';
const THEMES = new Set(['light', 'dark', 'system']);
const DEFAULT_VIEWS = new Set(['projects', 'recent', 'favorites']);
const FILE_TYPES = ['DOCUMENT', 'IMAGE', 'ARCHIVE'];
const TYPE_KEYS = Object.freeze({
  DOCUMENT: 'documents',
  IMAGE: 'images',
  LINK: 'links',
  AI_CHAT: 'aiChats',
  ARCHIVE: 'archives',
  NOTE: 'notes'
});

async function ensureWorkspaceSettings() {
  let settings = await WorkspaceSettings.findOne({ key: PRIMARY_KEY });
  if (settings) return settings;

  try {
    settings = await WorkspaceSettings.create({ key: PRIMARY_KEY });
  } catch (error) {
    // The project-number allocator may create the singleton at the same time.
    if (error?.code !== 11000) throw error;
  }

  settings = await WorkspaceSettings.findOne({ key: PRIMARY_KEY });
  if (!settings) throw new Error('Workspace settings could not be initialized.');
  return settings;
}

function databaseFailure(res, operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Project Vault] Settings ${operation} failed (${error?.name ?? 'Error'}).`);
  }
  return res.status(503).json({
    success: false,
    error: {
      code: 'SETTINGS_UNAVAILABLE',
      message: 'Workspace settings are temporarily unavailable. Please try again.'
    }
  });
}

function validationFailure(res, message) {
  return res.status(400).json({
    success: false,
    error: { code: 'SETTINGS_VALIDATION_FAILED', message }
  });
}

export async function getWorkspaceSettings(_req, res) {
  try {
    await connectToDatabase();

    const [settings, projectCount, folderCount, resourceGroups, fileStats, security] = await Promise.all([
      ensureWorkspaceSettings(),
      Project.countDocuments({ deletedAt: null }),
      Folder.countDocuments({ deletedAt: null }),
      Resource.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$type', count: { $sum: 1 } } }
      ]),
      Resource.aggregate([
        { $match: {
          deletedAt: null,
          type: { $in: FILE_TYPES },
          'file.uploadStatus': 'READY'
        } },
        { $group: {
          _id: null,
          uploadedFileCount: { $sum: 1 },
          uploadedBytes: { $sum: { $ifNull: ['$file.fileSize', 0] } }
        } }
      ]),
      WorkspaceSecurity.findOne({ key: PRIMARY_KEY }).select('lastLoginAt pinChangedAt').lean()
    ]);

    const resourceCounts = {
      documents: 0,
      images: 0,
      links: 0,
      aiChats: 0,
      archives: 0,
      notes: 0
    };
    for (const row of resourceGroups) {
      const key = TYPE_KEYS[row._id];
      if (key) resourceCounts[key] = row.count;
    }

    const resourceCount = Object.values(resourceCounts).reduce((total, count) => total + count, 0);
    const storedFiles = fileStats[0] || { uploadedFileCount: 0, uploadedBytes: 0 };

    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      data: {
        settings: {
          theme: settings.theme || 'system',
          defaultView: settings.defaultView || 'projects'
        },
        storage: {
          projectCount,
          folderCount,
          resourceCount,
          resourceCounts,
          uploadedFileCount: storedFiles.uploadedFileCount,
          uploadedBytes: storedFiles.uploadedBytes
        },
        security: {
          lastLoginAt: security?.lastLoginAt || null,
          pinChangedAt: security?.pinChangedAt || null
        },
        application: { name: 'Project Vault', version: '0.2.0' }
      }
    });
  } catch (error) {
    return databaseFailure(res, 'read', error);
  }
}

export async function updateWorkspaceSettings(req, res) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return validationFailure(res, 'Provide a valid settings object.');
  }

  const keys = Object.keys(body);
  if (keys.length === 0 || keys.some((key) => !['theme', 'defaultView'].includes(key))) {
    return validationFailure(res, 'Only theme and default view preferences can be changed.');
  }

  const updates = {};
  if (Object.hasOwn(body, 'theme')) {
    if (typeof body.theme !== 'string' || !THEMES.has(body.theme)) {
      return validationFailure(res, 'Theme must be light, dark, or system.');
    }
    updates.theme = body.theme;
  }

  if (Object.hasOwn(body, 'defaultView')) {
    if (typeof body.defaultView !== 'string' || !DEFAULT_VIEWS.has(body.defaultView)) {
      return validationFailure(res, 'Default view must be projects, recent, or favorites.');
    }
    updates.defaultView = body.defaultView;
  }

  try {
    await connectToDatabase();
    await ensureWorkspaceSettings();
    const settings = await WorkspaceSettings.findOneAndUpdate(
      { key: PRIMARY_KEY },
      { $set: updates },
      { new: true, runValidators: true }
    ).select('theme defaultView').lean();

    if (!settings) throw new Error('Workspace settings could not be updated.');
    res.set('Cache-Control', 'no-store');
    return res.status(200).json({
      success: true,
      data: {
        settings: {
          theme: settings.theme || 'system',
          defaultView: settings.defaultView || 'projects'
        }
      },
      message: 'Workspace preferences saved.'
    });
  } catch (error) {
    return databaseFailure(res, 'update', error);
  }
}
