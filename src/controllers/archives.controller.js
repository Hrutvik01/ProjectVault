import { createHash, randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import {
  MAX_ARCHIVE_BYTES_LIMIT,
  normalizeArchiveFolderId,
  sanitizeArchiveFilename,
  validateArchiveUpload
} from '../validators/archive-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const ARCHIVE_ID_PATTERN = /^[a-f\d]{24}$/i;

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function isValidId(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function logFailure(operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    // Never log archive contents, credentials, Blob tokens or signed URLs.
    console.error(`[Project Vault] ${operation} failed (${error?.name || 'Error'}).`);
  }
}

function validationFailure(res, errors) {
  return failure(res, 400, 'ARCHIVE_VALIDATION_FAILED',
    Object.values(errors)[0] || 'Check the ZIP archive details and try again.', { fields: errors });
}

function archiveDto(resource, folderPath = '') {
  return {
    id: String(resource._id),
    projectId: String(resource.projectId),
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath,
    type: 'ARCHIVE',
    isFavorite: resource.isFavorite === true,
    title: resource.title,
    description: resource.description || '',
    fileName: resource.file?.originalFileName || '',
    mimeType: resource.file?.mimeType || 'application/zip',
    fileSize: Number(resource.file?.fileSize || 0),
    checksum: resource.file?.checksum || '',
    uploadStatus: resource.file?.uploadStatus || 'FAILED',
    createdAt: resource.createdAt || null,
    updatedAt: resource.updatedAt || null
  };
}

async function getActiveProject(projectId) {
  return Project.exists({ _id: projectId, deletedAt: null });
}

async function getFolderPaths(projectId) {
  const folders = await Folder.find({ projectId, deletedAt: null })
    .select('_id name ancestorIds')
    .lean();
  const byId = new Map(folders.map((folder) => [String(folder._id), folder]));
  const paths = new Map();
  for (const folder of folders) {
    const ids = [...(folder.ancestorIds || []), folder._id];
    paths.set(String(folder._id), ids
      .map((id) => byId.get(String(id))?.name)
      .filter(Boolean)
      .join(' / '));
  }
  return paths;
}

function normalizeFolderQuery(value) {
  if (value === undefined || value === 'all') return { valid: true, mode: 'all', folderId: null };
  const normalized = normalizeArchiveFolderId(value);
  if (!normalized.valid) return { valid: false, mode: 'invalid', folderId: null };
  return { valid: true, mode: 'folder', folderId: normalized.folderId };
}

export async function listProjectArchives(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }

  const requestedFolder = normalizeFolderQuery(typeof req.query.folderId === 'string' ? req.query.folderId : 'all');
  if (!requestedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const query = { projectId, type: 'ARCHIVE', deletedAt: null, 'file.uploadStatus': 'READY' };
    if (requestedFolder.mode === 'folder') {
      if (requestedFolder.folderId && !(await Folder.exists({
        _id: requestedFolder.folderId, projectId, deletedAt: null
      }))) {
        return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is not available in this project.');
      }
      query.folderId = requestedFolder.folderId;
    }

    const [archives, folderPaths, totalArchives] = await Promise.all([
      Resource.find(query)
        .select('projectId folderId title description file.originalFileName file.mimeType file.fileSize file.checksum file.uploadStatus isFavorite createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .lean(),
      getFolderPaths(projectId),
      Resource.countDocuments({ projectId, type: 'ARCHIVE', deletedAt: null, 'file.uploadStatus': 'READY' })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        archives: archives.map((archive) => archiveDto(
          archive,
          archive.folderId ? folderPaths.get(String(archive.folderId)) || '' : ''
        )),
        totalArchives
      }
    });
  } catch (error) {
    logFailure('Archive list', error);
    return failure(res, 503, 'ARCHIVES_UNAVAILABLE', 'Your ZIP archives are temporarily unavailable. Please try again.');
  }
}

export async function uploadProjectArchive(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }
  if (!Buffer.isBuffer(req.body)) {
    return failure(res, 400, 'ARCHIVE_BODY_REQUIRED', 'Choose a ZIP archive to upload.');
  }

  const validation = validateArchiveUpload({
    filename: req.query.filename,
    title: req.query.title,
    description: req.query.description,
    buffer: req.body
  });
  if (!validation.valid) return validationFailure(res, validation.errors);
  if (validation.values.fileSize > MAX_ARCHIVE_BYTES_LIMIT) {
    return failure(res, 413, 'ARCHIVE_TOO_LARGE', 'ZIP archives must be 4 MB or smaller.');
  }

  const normalizedFolder = normalizeArchiveFolderId(req.query.folderId);
  if (!normalizedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');

  let blobPathname = null;
  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }
    if (normalizedFolder.folderId && !(await Folder.exists({
      _id: normalizedFolder.folderId, projectId, deletedAt: null
    }))) {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }

    const { put } = await import('@vercel/blob');
    const safeName = sanitizeArchiveFilename(validation.values.originalFileName);
    const storageName = `project-vault/archives/${projectId}/${randomUUID()}-${safeName}`;
    const blob = await put(storageName, req.body, {
      access: 'private',
      addRandomSuffix: true,
      contentType: validation.values.mimeType
    });
    blobPathname = blob.pathname;

    const checksum = createHash('sha256').update(req.body).digest('hex');
    const resource = await Resource.create({
      projectId,
      folderId: normalizedFolder.folderId,
      type: 'ARCHIVE',
      title: validation.values.title,
      description: validation.values.description,
      file: {
        originalFileName: validation.values.originalFileName,
        blobPathname: blob.pathname,
        blobUrl: blob.url,
        mimeType: validation.values.mimeType,
        fileSize: validation.values.fileSize,
        checksum,
        uploadStatus: 'READY'
      }
    });

    return res.status(201).json({
      success: true,
      data: { archive: archiveDto(resource) },
      message: 'ZIP archive uploaded successfully.'
    });
  } catch (error) {
    if (blobPathname) {
      try {
        const { del } = await import('@vercel/blob');
        await del(blobPathname);
      } catch (cleanupError) {
        logFailure('Orphaned archive cleanup', cleanupError);
      }
    }
    logFailure('Archive upload', error);
    return failure(res, 503, 'ARCHIVE_UPLOAD_FAILED', 'The ZIP archive could not be saved. Check private Blob storage configuration and try again.');
  }
}

function makeContentDisposition(filename) {
  const fallback = filename.replace(/[^\x20-\x7E]|["\\;]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function downloadProjectArchive(req, res) {
  const projectId = String(req.params.projectId || '');
  const archiveId = String(req.params.archiveId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(archiveId, ARCHIVE_ID_PATTERN)) return failure(res, 400, 'INVALID_ARCHIVE_ID', 'The archive identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const archive = await Resource.findOne({
      _id: archiveId,
      projectId,
      type: 'ARCHIVE',
      deletedAt: null,
      'file.uploadStatus': 'READY'
    }).select('title file.originalFileName file.blobPathname file.mimeType file.fileSize');

    if (!archive?.file?.blobPathname) return failure(res, 404, 'ARCHIVE_NOT_FOUND', 'This ZIP archive is not available.');

    const { get } = await import('@vercel/blob');
    const blob = await get(archive.file.blobPathname, { access: 'private' });
    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return failure(res, 404, 'ARCHIVE_FILE_NOT_FOUND', 'The original ZIP archive could not be found.');
    }

    const originalName = sanitizeArchiveFilename(archive.file.originalFileName) || 'archive.zip';
    res.status(200);
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Length', String(archive.file.fileSize || blob.blob?.size || 0));
    res.setHeader('Content-Disposition', makeContentDisposition(originalName));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

    const stream = Readable.fromWeb(blob.stream);
    stream.on('error', (error) => {
      logFailure('Archive download stream', error);
      if (res.headersSent) res.destroy(error);
      else res.status(500).end();
    });
    return stream.pipe(res);
  } catch (error) {
    logFailure('Archive download', error);
    return failure(res, 503, 'ARCHIVE_DOWNLOAD_FAILED', 'The ZIP archive could not be downloaded. Please try again.');
  }
}

export async function updateProjectArchive(req, res) {
  const projectId = String(req.params.projectId || '');
  const archiveId = String(req.params.archiveId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(archiveId, ARCHIVE_ID_PATTERN)) return failure(res, 400, 'INVALID_ARCHIVE_ID', 'The archive identifier is not valid.');

  const body = req.body || {};
  const hasTitle = Object.hasOwn(body, 'title');
  const hasDescription = Object.hasOwn(body, 'description');
  const hasFolderId = Object.hasOwn(body, 'folderId');
  if (!hasTitle && !hasDescription && !hasFolderId) {
    return failure(res, 400, 'ARCHIVE_UPDATE_EMPTY', 'Provide archive details or a folder destination to update.');
  }

  const title = hasTitle && typeof body.title === 'string' ? body.title.trim() : undefined;
  const description = hasDescription && typeof body.description === 'string' ? body.description.trim() : undefined;
  const errors = {};
  if (hasTitle && (!title || title.length > 200)) errors.title = 'Archive title is required and must be 200 characters or fewer.';
  if (hasDescription && (typeof body.description !== 'string' || description.length > 2000)) errors.description = 'Description must be 2,000 characters or fewer.';
  if (Object.keys(errors).length) return validationFailure(res, errors);

  const normalizedFolder = hasFolderId ? normalizeArchiveFolderId(body.folderId) : null;
  if (normalizedFolder && !normalizedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const archive = await Resource.findOne({ _id: archiveId, projectId, type: 'ARCHIVE', deletedAt: null });
    if (!archive) return failure(res, 404, 'ARCHIVE_NOT_FOUND', 'This ZIP archive is not available.');

    if (normalizedFolder?.folderId && !(await Folder.exists({
      _id: normalizedFolder.folderId, projectId, deletedAt: null
    }))) {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }
    if (hasTitle) archive.title = title;
    if (hasDescription) archive.description = description;
    if (normalizedFolder) archive.folderId = normalizedFolder.folderId;
    await archive.save();

    return res.status(200).json({
      success: true,
      data: { archive: archiveDto(archive) },
      message: 'Archive details updated.'
    });
  } catch (error) {
    logFailure('Archive update', error);
    return failure(res, 503, 'ARCHIVE_UPDATE_FAILED', 'The archive details could not be updated.');
  }
}

export async function softDeleteProjectArchive(req, res) {
  const projectId = String(req.params.projectId || '');
  const archiveId = String(req.params.archiveId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(archiveId, ARCHIVE_ID_PATTERN)) return failure(res, 400, 'INVALID_ARCHIVE_ID', 'The archive identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const archive = await Resource.findOne({ _id: archiveId, projectId, type: 'ARCHIVE', deletedAt: null });
    if (!archive) return failure(res, 404, 'ARCHIVE_NOT_FOUND', 'This ZIP archive is not available.');

    archive.deletedAt = new Date();
    await archive.save();
    // Retain the private Blob object so a future Trash/recovery feature can restore it.
    return res.status(200).json({
      success: true,
      data: { id: String(archive._id), deletedAt: archive.deletedAt },
      message: 'Archive moved to deleted items.'
    });
  } catch (error) {
    logFailure('Archive deletion', error);
    return failure(res, 503, 'ARCHIVE_DELETE_FAILED', 'The ZIP archive could not be removed.');
  }
}
