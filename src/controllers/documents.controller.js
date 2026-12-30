import { createHash, randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import { extractDocxPreviewText } from '../services/document-preview.js';
import {
  MAX_DOCUMENT_BYTES_LIMIT,
  normalizeDocumentFolderId,
  sanitizeOriginalFilename,
  validateDocumentUpload
} from '../validators/document-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const DOCUMENT_ID_PATTERN = /^[a-f\d]{24}$/i;

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function isValidProjectId(value) {
  return typeof value === 'string' && PROJECT_ID_PATTERN.test(value);
}

function isValidDocumentId(value) {
  return typeof value === 'string' && DOCUMENT_ID_PATTERN.test(value);
}

function validationFailure(res, errors) {
  return failure(res, 400, 'DOCUMENT_VALIDATION_FAILED',
    Object.values(errors)[0] || 'Check the document details and try again.', { fields: errors });
}

function logFailure(operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    // Never log credentials, Blob tokens, signed URLs, or uploaded file contents.
    console.error(`[Project Vault] ${operation} failed (${error?.name || 'Error'}).`);
  }
}

function documentDto(resource, folderPath = '') {
  return {
    id: String(resource._id),
    projectId: String(resource.projectId),
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath,
    type: 'DOCUMENT',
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

export async function listProjectDocuments(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidProjectId(projectId)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const query = { projectId, type: 'DOCUMENT', deletedAt: null, 'file.uploadStatus': 'READY' };
    const requestedFolder = typeof req.query.folderId === 'string' ? req.query.folderId : 'all';
    if (requestedFolder !== 'all') {
      if (requestedFolder === 'root' || requestedFolder === '') query.folderId = null;
      else {
        if (!mongoose.isValidObjectId(requestedFolder)) {
          return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
        }
        const folder = await Folder.exists({ _id: requestedFolder, projectId, deletedAt: null });
        if (!folder) return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is not available in this project.');
        query.folderId = requestedFolder;
      }
    }

    const [documents, folderPaths, totalDocuments] = await Promise.all([
      Resource.find(query)
        .select('projectId folderId title description file.originalFileName file.mimeType file.fileSize file.checksum file.uploadStatus isFavorite createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .lean(),
      getFolderPaths(projectId),
      Resource.countDocuments({ projectId, type: 'DOCUMENT', deletedAt: null, 'file.uploadStatus': 'READY' })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        documents: documents.map((document) => documentDto(document, document.folderId ? folderPaths.get(String(document.folderId)) || '' : '')),
        totalDocuments
      }
    });
  } catch (error) {
    logFailure('Document list', error);
    return failure(res, 503, 'DOCUMENTS_UNAVAILABLE', 'Your documents are temporarily unavailable. Please try again.');
  }
}

export async function listRecentDocuments(_req, res) {
  try {
    await connectToDatabase();
    const rows = await Resource.find({ type: 'DOCUMENT', deletedAt: null, 'file.uploadStatus': 'READY' })
      .select('projectId title description file.originalFileName file.mimeType file.fileSize createdAt')
      .populate({ path: 'projectId', select: 'name deletedAt', match: { deletedAt: null } })
      .sort({ createdAt: -1, _id: -1 })
      .limit(6)
      .lean();

    const documents = rows.filter((row) => row.projectId).map((row) => ({
      id: String(row._id),
      projectId: String(row.projectId._id),
      projectName: row.projectId.name,
      title: row.title,
      fileName: row.file?.originalFileName || '',
      mimeType: row.file?.mimeType || '',
      fileSize: Number(row.file?.fileSize || 0),
      createdAt: row.createdAt || null
    }));
    return res.status(200).json({ success: true, data: { documents } });
  } catch (error) {
    logFailure('Recent document list', error);
    return failure(res, 503, 'DOCUMENTS_UNAVAILABLE', 'Recently added documents are temporarily unavailable.');
  }
}

export async function uploadProjectDocument(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidProjectId(projectId)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!Buffer.isBuffer(req.body)) return failure(res, 400, 'DOCUMENT_BODY_REQUIRED', 'Choose a document to upload.');

  const validation = validateDocumentUpload({
    filename: req.query.filename,
    title: req.query.title,
    description: req.query.description,
    buffer: req.body
  });
  if (!validation.valid) return validationFailure(res, validation.errors);
  if (validation.values.fileSize > MAX_DOCUMENT_BYTES_LIMIT) {
    return failure(res, 413, 'DOCUMENT_TOO_LARGE', 'Documents must be 4 MB or smaller.');
  }

  // The document upload form uses the literal 'root' value for the project root.
  // MongoDB stores root-level resources with folderId: null, so normalize it before
  // ObjectId validation instead of rejecting the UI sentinel as an invalid ID.
  const normalizedFolder = normalizeDocumentFolderId(req.query.folderId);
  if (!normalizedFolder.valid) {
    return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
  }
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
    const safeName = sanitizeOriginalFilename(validation.values.originalFileName);
    const storageName = `project-vault/documents/${projectId}/${randomUUID()}-${safeName}`;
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
      type: 'DOCUMENT',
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
      data: { document: documentDto(resource) },
      message: 'Document uploaded successfully.'
    });
  } catch (error) {
    if (blobPathname) {
      try {
        const { del } = await import('@vercel/blob');
        await del(blobPathname);
      } catch (cleanupError) {
        logFailure('Orphaned document cleanup', cleanupError);
      }
    }
    logFailure('Document upload', error);
    return failure(res, 503, 'DOCUMENT_UPLOAD_FAILED', 'The document could not be saved. Check private Blob storage configuration and try again.');
  }
}

function makeContentDisposition(disposition, filename) {
  const fallback = filename.replace(/[^\x20-\x7E]|["\\;]/g, '_');
  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function downloadProjectDocument(req, res) {
  const projectId = String(req.params.projectId || '');
  const documentId = String(req.params.documentId || '');
  if (!isValidProjectId(projectId)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidDocumentId(documentId)) return failure(res, 400, 'INVALID_DOCUMENT_ID', 'The document identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const document = await Resource.findOne({ _id: documentId, projectId, type: 'DOCUMENT', deletedAt: null, 'file.uploadStatus': 'READY' })
      .select('title file.originalFileName file.blobPathname file.mimeType file.fileSize');
    if (!document?.file?.blobPathname) return failure(res, 404, 'DOCUMENT_NOT_FOUND', 'This document is not available.');

    const { get } = await import('@vercel/blob');
    const blob = await get(document.file.blobPathname, { access: 'private' });
    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return failure(res, 404, 'DOCUMENT_FILE_NOT_FOUND', 'The original document file could not be found.');
    }

    const originalName = sanitizeOriginalFilename(document.file.originalFileName) || 'document';
    const inlineRequested = req.query.inline === '1';
    const canPreviewInline = document.file.mimeType === 'application/pdf' || document.file.mimeType.startsWith('text/plain');
    const disposition = inlineRequested && canPreviewInline ? 'inline' : 'attachment';
    res.status(200);
    res.setHeader('Content-Type', document.file.mimeType || 'application/octet-stream');
    res.setHeader('Content-Length', String(document.file.fileSize || blob.blob.size || 0));
    res.setHeader('Content-Disposition', makeContentDisposition(disposition, originalName));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');

    const stream = Readable.fromWeb(blob.stream);
    stream.on('error', (error) => {
      logFailure('Document download stream', error);
      if (res.headersSent) res.destroy(error);
      else res.status(500).end();
    });
    stream.pipe(res);
  } catch (error) {
    logFailure('Document download', error);
    return failure(res, 503, 'DOCUMENT_DOWNLOAD_FAILED', 'The document could not be downloaded. Please try again.');
  }
}

async function readPrivateBlobBuffer(webStream, maxBytes = MAX_DOCUMENT_BYTES_LIMIT) {
  const stream = Readable.fromWeb(webStream);
  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of stream) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buffer.length;
    if (totalBytes > maxBytes) {
      throw new Error('The document exceeds the preview processing limit.');
    }
    chunks.push(buffer);
  }

  return Buffer.concat(chunks, totalBytes);
}

export async function previewProjectDocument(req, res) {
  const projectId = String(req.params.projectId || '');
  const documentId = String(req.params.documentId || '');
  if (!isValidProjectId(projectId)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidDocumentId(documentId)) return failure(res, 400, 'INVALID_DOCUMENT_ID', 'The document identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');

    const document = await Resource.findOne({
      _id: documentId,
      projectId,
      type: 'DOCUMENT',
      deletedAt: null,
      'file.uploadStatus': 'READY'
    }).select('title file.originalFileName file.blobPathname file.mimeType file.fileSize');

    if (!document?.file?.blobPathname) return failure(res, 404, 'DOCUMENT_NOT_FOUND', 'This document is not available.');

    const mimeType = String(document.file.mimeType || 'application/octet-stream').toLowerCase();
    const isPdf = mimeType === 'application/pdf';
    const isText = mimeType.startsWith('text/plain');
    const isDocx = mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (!isPdf && !isText && !isDocx) {
      return failure(res, 415, 'DOCUMENT_PREVIEW_UNSUPPORTED', 'This document type cannot be previewed. Download the original file instead.');
    }

    const { get } = await import('@vercel/blob');
    const blob = await get(document.file.blobPathname, { access: 'private' });
    if (!blob || blob.statusCode !== 200 || !blob.stream) {
      return failure(res, 404, 'DOCUMENT_FILE_NOT_FOUND', 'The original document file could not be found.');
    }

    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');

    if (isDocx) {
      const originalBuffer = await readPrivateBlobBuffer(blob.stream);
      const previewText = await extractDocxPreviewText(originalBuffer);
      const body = previewText.trim() || 'This DOCX file does not contain readable text. Download the original file to inspect it.';
      const previewName = `${sanitizeOriginalFilename(document.file.originalFileName).replace(/\.docx$/i, '') || 'document'}-preview.txt`;
      const output = Buffer.from(body, 'utf8');
      res.status(200);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Length', String(output.length));
      res.setHeader('Content-Disposition', makeContentDisposition('inline', previewName));
      return res.end(output);
    }

    const originalName = sanitizeOriginalFilename(document.file.originalFileName) || (isPdf ? 'document.pdf' : 'document.txt');
    res.status(200);
    res.setHeader('Content-Type', isPdf ? 'application/pdf' : 'text/plain; charset=utf-8');
    res.setHeader('Content-Length', String(document.file.fileSize || blob.blob?.size || 0));
    res.setHeader('Content-Disposition', makeContentDisposition('inline', originalName));

    const stream = Readable.fromWeb(blob.stream);
    stream.on('error', (error) => {
      logFailure('Document preview stream', error);
      if (res.headersSent) res.destroy(error);
      else res.status(500).end();
    });
    return stream.pipe(res);
  } catch (error) {
    logFailure('Document preview', error);
    return failure(res, 503, 'DOCUMENT_PREVIEW_FAILED', 'The document preview could not be prepared. You can still download the original file.');
  }
}

export async function updateProjectDocument(req, res) {
  const projectId = String(req.params.projectId || '');
  const documentId = String(req.params.documentId || '');
  if (!isValidProjectId(projectId)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidDocumentId(documentId)) return failure(res, 400, 'INVALID_DOCUMENT_ID', 'The document identifier is not valid.');

  const hasTitle = Object.hasOwn(req.body || {}, 'title');
  const hasDescription = Object.hasOwn(req.body || {}, 'description');
  if (!hasTitle && !hasDescription) return failure(res, 400, 'DOCUMENT_UPDATE_EMPTY', 'Provide a title or description to update.');
  const title = hasTitle && typeof req.body.title === 'string' ? req.body.title.trim() : undefined;
  const description = hasDescription && typeof req.body.description === 'string' ? req.body.description.trim() : undefined;
  const errors = {};
  if (hasTitle && (!title || title.length > 200)) errors.title = 'Title is required and must be 200 characters or fewer.';
  if (hasDescription && (typeof req.body.description !== 'string' || description.length > 2000)) errors.description = 'Description must be 2,000 characters or fewer.';
  if (Object.keys(errors).length) return validationFailure(res, errors);

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const document = await Resource.findOne({ _id: documentId, projectId, type: 'DOCUMENT', deletedAt: null });
    if (!document) return failure(res, 404, 'DOCUMENT_NOT_FOUND', 'This document is not available.');
    if (hasTitle) document.title = title;
    if (hasDescription) document.description = description;
    await document.save();
    return res.status(200).json({ success: true, data: { document: documentDto(document) }, message: 'Document details updated.' });
  } catch (error) {
    logFailure('Document update', error);
    return failure(res, 503, 'DOCUMENT_UPDATE_FAILED', 'The document details could not be updated.');
  }
}

export async function softDeleteProjectDocument(req, res) {
  const projectId = String(req.params.projectId || '');
  const documentId = String(req.params.documentId || '');
  if (!isValidProjectId(projectId)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidDocumentId(documentId)) return failure(res, 400, 'INVALID_DOCUMENT_ID', 'The document identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const document = await Resource.findOne({ _id: documentId, projectId, type: 'DOCUMENT', deletedAt: null });
    if (!document) return failure(res, 404, 'DOCUMENT_NOT_FOUND', 'This document is not available.');
    document.deletedAt = new Date();
    await document.save();
    // The private Blob is intentionally retained for future Trash/recovery support.
    return res.status(200).json({ success: true, data: { id: String(document._id), deletedAt: document.deletedAt }, message: 'Document moved to deleted items.' });
  } catch (error) {
    logFailure('Document deletion', error);
    return failure(res, 503, 'DOCUMENT_DELETE_FAILED', 'The document could not be removed.');
  }
}
