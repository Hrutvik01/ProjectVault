import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import { normalizeNoteFolderId, validateNoteInput } from '../validators/note-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const NOTE_ID_PATTERN = /^[a-f\d]{24}$/i;

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function isValidId(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function logFailure(operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    // Never log note contents, session data or private workspace information.
    console.error(`[Project Vault] ${operation} failed (${error?.name || 'Error'}).`);
  }
}

function validationFailure(res, errors) {
  return failure(res, 400, 'NOTE_VALIDATION_FAILED',
    Object.values(errors)[0] || 'Check the note details and try again.', { fields: errors });
}

function noteDto(resource, folderPath = '', includeContent = false) {
  const content = typeof resource.note?.content === 'string' ? resource.note.content : '';
  const result = {
    id: String(resource._id),
    projectId: String(resource.projectId),
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath,
    type: 'NOTE',
    isFavorite: resource.isFavorite === true,
    title: resource.title,
    description: resource.description || '',
    contentPreview: content.slice(0, 260),
    contentLength: content.length,
    contentFormat: resource.note?.contentFormat || 'MARKDOWN',
    createdAt: resource.createdAt || null,
    updatedAt: resource.updatedAt || null
  };
  if (includeContent) result.content = content;
  return result;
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
  if (value === undefined || value === 'all') return { valid: true, all: true, folderId: null };
  const normalized = normalizeNoteFolderId(value);
  return { ...normalized, all: false };
}

function noteQuery(projectId, noteId) {
  return { _id: noteId, projectId, type: 'NOTE', deletedAt: null };
}

export async function listProjectNotes(req, res) {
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

    const query = { projectId, type: 'NOTE', deletedAt: null };
    if (!requestedFolder.all) {
      if (requestedFolder.folderId && !(await Folder.exists({
        _id: requestedFolder.folderId, projectId, deletedAt: null
      }))) {
        return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is not available in this project.');
      }
      query.folderId = requestedFolder.folderId;
    }

    const [notes, folderPaths, totalNotes] = await Promise.all([
      Resource.find(query)
        .select('projectId folderId title description note.content note.contentFormat isFavorite createdAt updatedAt')
        .sort({ updatedAt: -1, _id: -1 })
        .lean(),
      getFolderPaths(projectId),
      Resource.countDocuments({ projectId, type: 'NOTE', deletedAt: null })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        notes: notes.map((note) => noteDto(
          note,
          note.folderId ? folderPaths.get(String(note.folderId)) || '' : ''
        )),
        totalNotes
      }
    });
  } catch (error) {
    logFailure('Note list', error);
    return failure(res, 503, 'NOTES_UNAVAILABLE', 'Your project notes are temporarily unavailable. Please try again.');
  }
}

export async function getProjectNote(req, res) {
  const projectId = String(req.params.projectId || '');
  const noteId = String(req.params.noteId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(noteId, NOTE_ID_PATTERN)) return failure(res, 400, 'INVALID_NOTE_ID', 'The note identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const note = await Resource.findOne(noteQuery(projectId, noteId))
      .select('projectId folderId title description note.content note.contentFormat isFavorite createdAt updatedAt')
      .lean();
    if (!note) return failure(res, 404, 'NOTE_NOT_FOUND', 'This note is not available.');
    const folderPaths = await getFolderPaths(projectId);
    return res.status(200).json({
      success: true,
      data: { note: noteDto(note, note.folderId ? folderPaths.get(String(note.folderId)) || '' : '', true) }
    });
  } catch (error) {
    logFailure('Note details', error);
    return failure(res, 503, 'NOTE_UNAVAILABLE', 'This note could not be opened. Please try again.');
  }
}

export async function createProjectNote(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');

  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const validation = validateNoteInput({
    title: body.title,
    description: body.description ?? '',
    content: body.content ?? '',
    contentFormat: body.contentFormat ?? 'MARKDOWN'
  });
  if (!validation.valid) return validationFailure(res, validation.errors);

  const normalizedFolder = normalizeNoteFolderId(body.folderId);
  if (!normalizedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    if (normalizedFolder.folderId && !(await Folder.exists({
      _id: normalizedFolder.folderId, projectId, deletedAt: null
    }))) return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');

    const resource = await Resource.create({
      projectId,
      folderId: normalizedFolder.folderId,
      type: 'NOTE',
      title: validation.values.title,
      description: validation.values.description,
      note: {
        content: validation.values.content,
        contentFormat: validation.values.contentFormat
      }
    });

    return res.status(201).json({
      success: true,
      data: { note: noteDto(resource, '', true) },
      message: 'Note created successfully.'
    });
  } catch (error) {
    logFailure('Note create', error);
    return failure(res, 503, 'NOTE_CREATE_FAILED', 'The note could not be saved. Please try again.');
  }
}

export async function updateProjectNote(req, res) {
  const projectId = String(req.params.projectId || '');
  const noteId = String(req.params.noteId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(noteId, NOTE_ID_PATTERN)) return failure(res, 400, 'INVALID_NOTE_ID', 'The note identifier is not valid.');

  const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const resource = await Resource.findOne(noteQuery(projectId, noteId));
    if (!resource) return failure(res, 404, 'NOTE_NOT_FOUND', 'This note is not available.');

    const validation = validateNoteInput({
      title: body.title ?? resource.title,
      description: body.description ?? resource.description ?? '',
      content: body.content ?? resource.note?.content ?? '',
      contentFormat: body.contentFormat ?? resource.note?.contentFormat ?? 'MARKDOWN'
    });
    if (!validation.valid) return validationFailure(res, validation.errors);

    let folderId = resource.folderId ? String(resource.folderId) : null;
    if (Object.hasOwn(body, 'folderId')) {
      const normalizedFolder = normalizeNoteFolderId(body.folderId);
      if (!normalizedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
      if (normalizedFolder.folderId && !(await Folder.exists({
        _id: normalizedFolder.folderId, projectId, deletedAt: null
      }))) return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
      folderId = normalizedFolder.folderId;
    }

    resource.title = validation.values.title;
    resource.description = validation.values.description;
    resource.folderId = folderId;
    resource.note = {
      content: validation.values.content,
      contentFormat: validation.values.contentFormat
    };
    await resource.save();

    const folderPaths = await getFolderPaths(projectId);
    return res.status(200).json({
      success: true,
      data: { note: noteDto(resource, resource.folderId ? folderPaths.get(String(resource.folderId)) || '' : '', true) },
      message: 'Note updated successfully.'
    });
  } catch (error) {
    logFailure('Note update', error);
    return failure(res, 503, 'NOTE_UPDATE_FAILED', 'The note could not be updated. Please try again.');
  }
}

function safeExportName(value) {
  const base = String(value || 'note')
    .normalize('NFKD')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return base || 'note';
}

function makeContentDisposition(filename) {
  const fallback = filename.replace(/[^\x20-\x7E]|["\\;]/g, '_');
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

export async function exportProjectNote(req, res) {
  const projectId = String(req.params.projectId || '');
  const noteId = String(req.params.noteId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(noteId, NOTE_ID_PATTERN)) return failure(res, 400, 'INVALID_NOTE_ID', 'The note identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const note = await Resource.findOne(noteQuery(projectId, noteId))
      .select('title note.content note.contentFormat')
      .lean();
    if (!note) return failure(res, 404, 'NOTE_NOT_FOUND', 'This note is not available.');

    const markdown = note.note?.contentFormat !== 'PLAIN_TEXT';
    const extension = markdown ? 'md' : 'txt';
    const filename = `${safeExportName(note.title)}.${extension}`;
    res.status(200);
    res.setHeader('Content-Type', markdown ? 'text/markdown; charset=utf-8' : 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', makeContentDisposition(filename));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    return res.send(typeof note.note?.content === 'string' ? note.note.content : '');
  } catch (error) {
    logFailure('Note export', error);
    return failure(res, 503, 'NOTE_EXPORT_FAILED', 'The note could not be exported. Please try again.');
  }
}

export async function softDeleteProjectNote(req, res) {
  const projectId = String(req.params.projectId || '');
  const noteId = String(req.params.noteId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(noteId, NOTE_ID_PATTERN)) return failure(res, 400, 'INVALID_NOTE_ID', 'The note identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const note = await Resource.findOne(noteQuery(projectId, noteId));
    if (!note) return failure(res, 404, 'NOTE_NOT_FOUND', 'This note is not available.');
    note.deletedAt = new Date();
    await note.save();
    return res.status(200).json({ success: true, message: 'Note moved to deleted items.' });
  } catch (error) {
    logFailure('Note delete', error);
    return failure(res, 503, 'NOTE_DELETE_FAILED', 'The note could not be removed. Please try again.');
  }
}
