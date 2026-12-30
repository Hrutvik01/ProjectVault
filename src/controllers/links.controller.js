import mongoose from 'mongoose';
import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import { normalizeLinkFolderId, validateLinkInput } from '../validators/link-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const LINK_ID_PATTERN = /^[a-f\d]{24}$/i;

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function isValidId(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function logFailure(operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    // Do not log saved URLs, credentials, session values, or request bodies.
    console.error(`[Project Vault] ${operation} failed (${error?.name || 'Error'}).`);
  }
}

function validationFailure(res, errors) {
  return failure(res, 400, 'LINK_VALIDATION_FAILED',
    Object.values(errors)[0] || 'Check the link details and try again.', { fields: errors });
}

function linkDto(resource, folderPath = '') {
  return {
    id: String(resource._id),
    projectId: String(resource.projectId),
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath,
    type: 'LINK',
    isFavorite: resource.isFavorite === true,
    title: resource.title,
    description: resource.description || '',
    url: resource.link?.url || '',
    domain: resource.link?.domain || '',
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
    paths.set(String(folder._id), ids.map((id) => byId.get(String(id))?.name).filter(Boolean).join(' / '));
  }
  return paths;
}

export async function listProjectLinks(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }

  const requestedFolder = typeof req.query.folderId === 'string' ? req.query.folderId : 'all';
  let folderFilter = null;
  if (requestedFolder !== 'all') {
    const normalized = normalizeLinkFolderId(requestedFolder);
    if (!normalized.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
    folderFilter = normalized.folderId;
  }

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const query = { projectId, type: 'LINK', deletedAt: null };
    if (requestedFolder !== 'all') {
      if (folderFilter && !(await Folder.exists({ _id: folderFilter, projectId, deletedAt: null }))) {
        return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is not available in this project.');
      }
      query.folderId = folderFilter;
    }

    const [links, folderPaths, totalLinks] = await Promise.all([
      Resource.find(query)
        .select('projectId folderId title description link.url link.domain isFavorite createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .lean(),
      getFolderPaths(projectId),
      Resource.countDocuments({ projectId, type: 'LINK', deletedAt: null })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        links: links.map((link) => linkDto(link, link.folderId ? folderPaths.get(String(link.folderId)) || '' : '')),
        totalLinks
      }
    });
  } catch (error) {
    logFailure('Link list', error);
    return failure(res, 503, 'LINKS_UNAVAILABLE', 'Your saved links are temporarily unavailable. Please try again.');
  }
}

export async function createProjectLink(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }

  const validation = validateLinkInput(req.body || {});
  if (!validation.valid) return validationFailure(res, validation.errors);
  const normalizedFolder = normalizeLinkFolderId(req.body?.folderId);
  if (!normalizedFolder.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }
    if (normalizedFolder.folderId && !(await Folder.exists({ _id: normalizedFolder.folderId, projectId, deletedAt: null }))) {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }

    const resource = await Resource.create({
      projectId,
      folderId: normalizedFolder.folderId,
      type: 'LINK',
      title: validation.values.title,
      description: validation.values.description,
      link: { url: validation.values.url, domain: validation.values.domain }
    });

    return res.status(201).json({
      success: true,
      data: { link: linkDto(resource) },
      message: 'Link saved successfully.'
    });
  } catch (error) {
    logFailure('Link creation', error);
    return failure(res, 503, 'LINK_CREATE_FAILED', 'The link could not be saved. Please try again.');
  }
}

export async function updateProjectLink(req, res) {
  const projectId = String(req.params.projectId || '');
  const linkId = String(req.params.linkId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(linkId, LINK_ID_PATTERN)) return failure(res, 400, 'INVALID_LINK_ID', 'The link identifier is not valid.');

  const body = req.body || {};
  const hasTitle = Object.hasOwn(body, 'title');
  const hasDescription = Object.hasOwn(body, 'description');
  const hasUrl = Object.hasOwn(body, 'url');
  const hasFolderId = Object.hasOwn(body, 'folderId');
  if (!hasTitle && !hasDescription && !hasUrl && !hasFolderId) {
    return failure(res, 400, 'LINK_UPDATE_EMPTY', 'Provide link details or a folder destination to update.');
  }

  const normalizedFolder = hasFolderId ? normalizeLinkFolderId(body.folderId) : null;
  if (normalizedFolder && !normalizedFolder.valid) {
    return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
  }

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const resource = await Resource.findOne({ _id: linkId, projectId, type: 'LINK', deletedAt: null });
    if (!resource) return failure(res, 404, 'LINK_NOT_FOUND', 'This saved link is not available.');

    const validation = validateLinkInput({
      url: hasUrl ? body.url : resource.link?.url,
      title: hasTitle ? body.title : resource.title,
      description: hasDescription ? body.description : resource.description
    });
    if (!validation.valid) return validationFailure(res, validation.errors);

    if (normalizedFolder?.folderId && !(await Folder.exists({ _id: normalizedFolder.folderId, projectId, deletedAt: null }))) {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }

    resource.title = validation.values.title;
    resource.description = validation.values.description;
    resource.link = { url: validation.values.url, domain: validation.values.domain };
    if (normalizedFolder) resource.folderId = normalizedFolder.folderId;
    await resource.save();

    return res.status(200).json({
      success: true,
      data: { link: linkDto(resource) },
      message: 'Link details updated.'
    });
  } catch (error) {
    logFailure('Link update', error);
    return failure(res, 503, 'LINK_UPDATE_FAILED', 'The saved link could not be updated.');
  }
}

export async function softDeleteProjectLink(req, res) {
  const projectId = String(req.params.projectId || '');
  const linkId = String(req.params.linkId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(linkId, LINK_ID_PATTERN)) return failure(res, 400, 'INVALID_LINK_ID', 'The link identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const resource = await Resource.findOne({ _id: linkId, projectId, type: 'LINK', deletedAt: null });
    if (!resource) return failure(res, 404, 'LINK_NOT_FOUND', 'This saved link is not available.');
    resource.deletedAt = new Date();
    await resource.save();
    return res.status(200).json({
      success: true,
      data: { id: String(resource._id), deletedAt: resource.deletedAt },
      message: 'Link moved to deleted items.'
    });
  } catch (error) {
    logFailure('Link deletion', error);
    return failure(res, 503, 'LINK_DELETE_FAILED', 'The saved link could not be removed.');
  }
}
