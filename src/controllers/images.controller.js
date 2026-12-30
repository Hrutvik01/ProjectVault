import { createHash, randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import {
  MAX_IMAGE_BYTES_LIMIT,
  normalizeImageFolderId,
  sanitizeImageFilename,
  validateImageUpload
} from '../validators/image-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const IMAGE_ID_PATTERN = /^[a-f\d]{24}$/i;

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function isValidId(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function logFailure(operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    // Never log credentials, Blob tokens, signed URLs, or uploaded file contents.
    console.error(`[Project Vault] ${operation} failed (${error?.name || 'Error'}).`);
  }
}

function imageDto(resource, folderPath = '') {
  return {
    id: String(resource._id),
    projectId: String(resource.projectId),
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath,
    type: 'IMAGE',
    isFavorite: resource.isFavorite === true,
    title: resource.title,
    description: resource.description || '',
    fileName: resource.file?.originalFileName || '',
    mimeType: resource.file?.mimeType || 'application/octet-stream',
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
    .select('_id name parentFolderId ancestorIds')
    .lean();
  const byId = new Map(folders.map((folder) => [String(folder._id), folder]));
  const paths = new Map();
  for (const folder of folders) {
    const ids = [...(folder.ancestorIds || []), folder._id];
    const path = ids.map((id) => byId.get(String(id))?.name).filter(Boolean).join(' / ');
    paths.set(String(folder._id), path);
  }
  return paths;
}

function validateFolderQuery(value) {
  if (value === undefined || value === 'all') return { valid: true, mode: 'all', folderId: null };
  const normalized = normalizeImageFolderId(value);
  if (!normalized.valid) return { valid: false, mode: 'invalid', folderId: null };
  return { valid: true, mode: 'folder', folderId: normalized.folderId };
}

export async function listProjectImages(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const requestedFolder = validateFolderQuery(typeof req.query.folderId === 'string' ? req.query.folderId : 'all');
    if (!requestedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');

    const query = { projectId, type: 'IMAGE', deletedAt: null, 'file.uploadStatus': 'READY' };
    if (requestedFolder.mode === 'folder') {
      if (requestedFolder.folderId && !(await Folder.exists({ _id: requestedFolder.folderId, projectId, deletedAt: null }))) {
        return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is not available in this project.');
      }
      query.folderId = requestedFolder.folderId;
    }

    const [images, folderPaths, totalImages] = await Promise.all([
      Resource.find(query)
        .select('projectId folderId title description file.originalFileName file.mimeType file.fileSize file.checksum file.uploadStatus isFavorite createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .lean(),
      getFolderPaths(projectId),
      Resource.countDocuments({ projectId, type: 'IMAGE', deletedAt: null, 'file.uploadStatus': 'READY' })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        images: images.map((image) => imageDto(image, image.folderId ? folderPaths.get(String(image.folderId)) || '' : '')),
        totalImages
      }
    });
  } catch (error) {
    logFailure('Image list', error);
    return failure(res, 503, 'IMAGES_UNAVAILABLE', 'Your images are temporarily unavailable. Please try again.');
  }
}

export async function uploadProjectImage(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }
  if (!Buffer.isBuffer(req.body)) {
    return failure(res, 400, 'IMAGE_BODY_REQUIRED', 'Choose an image to upload.');
  }

  const validation = validateImageUpload({
    filename: req.query.filename,
    title: req.query.title,
    description: req.query.description,
    buffer: req.body
  });
  if (!validation.valid) {
    return failure(res, 400, 'IMAGE_VALIDATION_FAILED',
      Object.values(validation.errors)[0] || 'Check the image details and try again.', { fields: validation.errors });
  }
  if (validation.values.fileSize > MAX_IMAGE_BYTES_LIMIT) {
    return failure(res, 413, 'IMAGE_TOO_LARGE', 'Images must be 8 MB or smaller.');
  }

  const normalizedFolder = normalizeImageFolderId(req.query.folderId);
  if (!normalizedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
  const folderId = normalizedFolder.folderId;

  let blobPathname = null;
  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }
    if (folderId && !(await Folder.exists({ _id: folderId, projectId, deletedAt: null }))) {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }

    const { put } = await import('@vercel/blob');
    const safeName = sanitizeImageFilename(validation.values.originalFileName);
    const storageName = `project-vault/images/${projectId}/${randomUUID()}-${safeName}`;
    const blob = await put(storageName, req.body, {
      access: 'private',
      addRandomSuffix: true,
      contentType: validation.values.mimeType
    });
    blobPathname = blob.pathname;

    const checksum = createHash('sha256').update(req.body).digest('hex');
    const resource = await Resource.create({
      projectId,
      folderId,
      type: 'IMAGE',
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
      data: { image: imageDto(resource) },
      message: 'Image uploaded successfully.'
    });
  } catch (error) {
    if (blobPathname) {
      try {
        const { del } = await import('@vercel/blob');
        await del(blobPathname);
      } catch (cleanupError) {
        logFailure('Orphaned image cleanup', cleanupError);
      }
    }
    logFailure('Image upload', error);
    return failure(res, 503, 'IMAGE_UPLOAD_FAILED', 'The image could not be saved. Check private Blob storage configuration and try again.');
  }
}

function makeContentDisposition(disposition, filename) {
  const fallback = filename.replace(/[^\x20-\x7E]|["\\;]/g, '_');
  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

async function findReadyImage(projectId, imageId) {
  return Resource.findOne({
    _id: imageId,
    projectId,
    type: 'IMAGE',
    deletedAt: null,
    'file.uploadStatus': 'READY'
  }).select('title file.originalFileName file.blobPathname file.mimeType file.fileSize');
}

async function streamProjectImage(req, res, disposition) {
  const projectId = String(req.params.projectId || '');
  const imageId = String(req.params.imageId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(imageId, IMAGE_ID_PATTERN)) return failure(res, 400, 'INVALID_IMAGE_ID', 'The image identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const image = await findReadyImage(projectId, imageId);
    if (!image?.file?.blobPathname) return failure(res, 404, 'IMAGE_NOT_FOUND', 'This image is not available.');

    const { get } = await import('@vercel/blob');
    const blob = await get(image.file.blobPathname, { access: 'private' });
    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return failure(res, 404, 'IMAGE_FILE_NOT_FOUND', 'The original image file could not be found.');
    }

    const originalName = sanitizeImageFilename(image.file.originalFileName) || 'image';
    res.status(200);
    res.setHeader('Content-Type', image.file.mimeType);
    res.setHeader('Content-Length', String(image.file.fileSize || blob.blob?.size || 0));
    res.setHeader('Content-Disposition', makeContentDisposition(disposition, originalName));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');

    const stream = Readable.fromWeb(blob.stream);
    stream.on('error', (error) => {
      logFailure('Image stream', error);
      if (res.headersSent) res.destroy(error);
      else res.status(500).end();
    });
    stream.pipe(res);
  } catch (error) {
    logFailure(disposition === 'inline' ? 'Image preview' : 'Image download', error);
    return failure(res, 503,
      disposition === 'inline' ? 'IMAGE_PREVIEW_FAILED' : 'IMAGE_DOWNLOAD_FAILED',
      disposition === 'inline' ? 'The image preview could not be loaded. Please try again.' : 'The image could not be downloaded. Please try again.');
  }
}

export async function previewProjectImage(req, res) {
  return streamProjectImage(req, res, 'inline');
}

export async function downloadProjectImage(req, res) {
  return streamProjectImage(req, res, 'attachment');
}

export async function updateProjectImage(req, res) {
  const projectId = String(req.params.projectId || '');
  const imageId = String(req.params.imageId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(imageId, IMAGE_ID_PATTERN)) return failure(res, 400, 'INVALID_IMAGE_ID', 'The image identifier is not valid.');

  const hasTitle = Object.hasOwn(req.body || {}, 'title');
  const hasDescription = Object.hasOwn(req.body || {}, 'description');
  if (!hasTitle && !hasDescription) return failure(res, 400, 'IMAGE_UPDATE_EMPTY', 'Provide a title or description to update.');
  const title = hasTitle && typeof req.body.title === 'string' ? req.body.title.trim() : undefined;
  const description = hasDescription && typeof req.body.description === 'string' ? req.body.description.trim() : undefined;
  const errors = {};
  if (hasTitle && (!title || title.length > 200)) errors.title = 'Title is required and must be 200 characters or fewer.';
  if (hasDescription && (typeof req.body.description !== 'string' || description.length > 2000)) errors.description = 'Description must be 2,000 characters or fewer.';
  if (Object.keys(errors).length) {
    return failure(res, 400, 'IMAGE_VALIDATION_FAILED', Object.values(errors)[0], { fields: errors });
  }

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const image = await Resource.findOne({ _id: imageId, projectId, type: 'IMAGE', deletedAt: null });
    if (!image) return failure(res, 404, 'IMAGE_NOT_FOUND', 'This image is not available.');
    if (hasTitle) image.title = title;
    if (hasDescription) image.description = description;
    await image.save();
    return res.status(200).json({ success: true, data: { image: imageDto(image) }, message: 'Image details updated.' });
  } catch (error) {
    logFailure('Image update', error);
    return failure(res, 503, 'IMAGE_UPDATE_FAILED', 'The image details could not be updated.');
  }
}

export async function softDeleteProjectImage(req, res) {
  const projectId = String(req.params.projectId || '');
  const imageId = String(req.params.imageId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(imageId, IMAGE_ID_PATTERN)) return failure(res, 400, 'INVALID_IMAGE_ID', 'The image identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const image = await Resource.findOne({ _id: imageId, projectId, type: 'IMAGE', deletedAt: null });
    if (!image) return failure(res, 404, 'IMAGE_NOT_FOUND', 'This image is not available.');
    image.deletedAt = new Date();
    await image.save();
    // Keep the private Blob so a future Trash/recovery feature can restore it.
    return res.status(200).json({
      success: true,
      data: { id: String(image._id), deletedAt: image.deletedAt },
      message: 'Image moved to deleted items.'
    });
  } catch (error) {
    logFailure('Image deletion', error);
    return failure(res, 503, 'IMAGE_DELETE_FAILED', 'The image could not be removed.');
  }
}
