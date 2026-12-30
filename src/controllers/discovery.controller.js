import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';

const ID_PATTERN = /^[a-f\d]{24}$/i;
const CATEGORY_TYPES = Object.freeze({
  documents: 'DOCUMENT',
  images: 'IMAGE',
  links: 'LINK',
  chats: 'AI_CHAT',
  archives: 'ARCHIVE',
  notes: 'NOTE'
});
const TYPE_LABELS = Object.freeze({
  DOCUMENT: 'Document', IMAGE: 'Image', LINK: 'Link', AI_CHAT: 'AI Chat', ARCHIVE: 'Archive', NOTE: 'Note'
});
const RESOURCE_SEARCH_FIELDS = Object.freeze([
  'title', 'description', 'tags',
  'file.originalFileName', 'link.url', 'link.domain',
  'aiChat.platform', 'aiChat.conversationUrl', 'note.content'
]);
const RESULT_LIMIT = 120;

function failure(res, status, code, message) {
  return res.status(status).json({ success: false, error: { code, message } });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function parseFilters(req) {
  const type = typeof req.query.type === 'string' ? req.query.type : 'all';
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'recent';
  const validTypes = new Set(['all', 'projects', ...Object.keys(CATEGORY_TYPES)]);
  if (!validTypes.has(type)) return { valid: false };
  if (!['recent', 'oldest', 'title'].includes(sort)) return { valid: false };
  return { valid: true, type, sort };
}

function sortFor(sort, projects = false) {
  if (sort === 'oldest') return { updatedAt: 1, _id: 1 };
  if (sort === 'title') return projects ? { name: 1, _id: 1 } : { title: 1, _id: 1 };
  return { updatedAt: -1, _id: -1 };
}

function projectDto(project) {
  return {
    id: String(project._id),
    projectNumber: project.projectNumber || null,
    name: project.name,
    description: project.description || '',
    icon: project.icon || 'folder',
    color: project.color || '#91A7B4',
    isFavorite: project.isFavorite === true,
    status: project.status || 'ACTIVE',
    progress: Number.isInteger(project.progress) ? project.progress : 0,
    createdAt: project.createdAt || null,
    updatedAt: project.updatedAt || null
  };
}

function resourceDto(resource, projectName, folderPath) {
  const rawType = resource.type;
  const type = Object.entries(CATEGORY_TYPES).find(([, value]) => value === rawType)?.[0] || 'documents';
  const fileName = resource.file?.originalFileName || '';
  const domain = resource.link?.domain || '';
  const platform = resource.aiChat?.platform || '';
  const url = resource.link?.url || '';
  const conversationUrl = resource.aiChat?.conversationUrl || '';
  const content = typeof resource.note?.content === 'string' ? resource.note.content : '';
  const previewText = resource.description || domain || fileName || platform || content.slice(0, 180) || '';
  return {
    id: String(resource._id),
    projectId: String(resource.projectId),
    projectName: projectName || 'Project',
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath: folderPath || '',
    type,
    resourceType: rawType,
    typeLabel: TYPE_LABELS[rawType] || 'Resource',
    title: resource.title,
    description: resource.description || '',
    previewText,
    isFavorite: resource.isFavorite === true,
    fileName,
    mimeType: resource.file?.mimeType || '',
    fileSize: Number(resource.file?.fileSize || 0),
    domain,
    url,
    platform,
    conversationUrl,
    contentPreview: content.slice(0, 180),
    contentFormat: resource.note?.contentFormat || '',
    createdAt: resource.createdAt || null,
    updatedAt: resource.updatedAt || null
  };
}

async function loadWorkspaceContext() {
  const projects = await Project.find({ deletedAt: null })
    .select('_id projectNumber name description icon color isFavorite status progress createdAt updatedAt')
    .lean();
  const projectById = new Map(projects.map((project) => [String(project._id), project]));
  const projectIds = projects.map((project) => project._id);
  if (!projectIds.length) return { projects, projectById, folderPaths: new Map() };

  const folders = await Folder.find({ projectId: { $in: projectIds }, deletedAt: null })
    .select('_id projectId name ancestorIds')
    .lean();
  const folderById = new Map(folders.map((folder) => [String(folder._id), folder]));
  const folderPaths = new Map();
  for (const folder of folders) {
    const ids = [...(folder.ancestorIds || []), folder._id];
    const path = ids.map((id) => folderById.get(String(id))?.name).filter(Boolean).join(' / ');
    folderPaths.set(String(folder._id), path);
  }
  return { projects, projectById, folderPaths };
}

function makeResourceSearchClause(query) {
  const regex = new RegExp(escapeRegex(query), 'i');
  return { $or: RESOURCE_SEARCH_FIELDS.map((field) => ({ [field]: regex })) };
}

async function buildResults({ query = '', type = 'all', sort = 'recent', favoritesOnly = false }) {
  const { projects: activeProjects, projectById, folderPaths } = await loadWorkspaceContext();
  const projectIds = activeProjects.map((project) => project._id);
  const includeProjects = type === 'all' || type === 'projects';
  const includeResources = type === 'all' || Object.hasOwn(CATEGORY_TYPES, type);
  let projectRows = [];
  let resourceRows = [];

  if (includeProjects) {
    const projectQuery = { deletedAt: null };
    if (favoritesOnly) projectQuery.isFavorite = true;
    if (query) projectQuery.$or = [
      { name: new RegExp(escapeRegex(query), 'i') },
      { description: new RegExp(escapeRegex(query), 'i') }
    ];
    projectRows = await Project.find(projectQuery).sort(sortFor(sort, true)).limit(RESULT_LIMIT).lean();
  }

  if (includeResources && projectIds.length) {
    const resourceQuery = { projectId: { $in: projectIds }, deletedAt: null };
    if (favoritesOnly) resourceQuery.isFavorite = true;
    if (type !== 'all') resourceQuery.type = CATEGORY_TYPES[type];
    resourceQuery.$and = [
      ...(query ? [makeResourceSearchClause(query)] : []),
      { $or: [{ type: { $nin: ['DOCUMENT', 'IMAGE', 'ARCHIVE'] } }, { 'file.uploadStatus': 'READY' }] }
    ];
    resourceRows = await Resource.find(resourceQuery)
      .select('projectId folderId type title description tags isFavorite file.originalFileName file.mimeType file.fileSize link.url link.domain aiChat.platform aiChat.conversationUrl note.content note.contentFormat createdAt updatedAt')
      .sort(sortFor(sort))
      .limit(RESULT_LIMIT)
      .lean();
  }

  const projects = projectRows.map(projectDto);
  const resources = resourceRows.map((resource) => {
    const projectId = String(resource.projectId);
    const project = projectById.get(projectId);
    const folderPath = resource.folderId ? folderPaths.get(String(resource.folderId)) || '' : '';
    return resourceDto(resource, project?.name, folderPath);
  });
  return { projects, resources, totalProjects: projects.length, totalResources: resources.length };
}

export async function searchWorkspace(req, res) {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (query.length < 2) return failure(res, 400, 'SEARCH_QUERY_TOO_SHORT', 'Enter at least 2 characters to search your workspace.');
  if (query.length > 120) return failure(res, 400, 'SEARCH_QUERY_TOO_LONG', 'Search terms must be 120 characters or fewer.');
  const filters = parseFilters(req);
  if (!filters.valid) return failure(res, 400, 'INVALID_SEARCH_FILTER', 'Choose a supported resource type and sort order.');

  try {
    await connectToDatabase();
    const data = await buildResults({ query, ...filters });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') console.error(`[Project Vault] Workspace search failed (${error?.name || 'Error'}).`);
    return failure(res, 503, 'SEARCH_UNAVAILABLE', 'Workspace search is temporarily unavailable. Please try again.');
  }
}

export async function listFavorites(req, res) {
  const filters = parseFilters(req);
  if (!filters.valid) return failure(res, 400, 'INVALID_FAVORITE_FILTER', 'Choose a supported resource type and sort order.');

  try {
    await connectToDatabase();
    const data = await buildResults({ ...filters, favoritesOnly: true });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') console.error(`[Project Vault] Favorites list failed (${error?.name || 'Error'}).`);
    return failure(res, 503, 'FAVORITES_UNAVAILABLE', 'Your favorites are temporarily unavailable. Please try again.');
  }
}

export async function setResourceFavorite(req, res) {
  const resourceId = String(req.params.resourceId || '');
  if (!ID_PATTERN.test(resourceId)) return failure(res, 400, 'INVALID_RESOURCE_ID', 'The resource identifier is not valid.');
  if (typeof req.body?.isFavorite !== 'boolean') {
    return failure(res, 400, 'INVALID_FAVORITE_STATUS', 'Favorite status must be true or false.');
  }

  try {
    await connectToDatabase();
    const current = await Resource.findOne({ _id: resourceId, deletedAt: null }).select('projectId').lean();
    if (!current) return failure(res, 404, 'RESOURCE_NOT_FOUND', 'This resource is not available in your workspace.');
    const activeProject = await Project.exists({ _id: current.projectId, deletedAt: null });
    if (!activeProject) return failure(res, 404, 'RESOURCE_NOT_FOUND', 'This resource is not available in your workspace.');

    const updated = await Resource.findOneAndUpdate(
      { _id: resourceId, projectId: current.projectId, deletedAt: null },
      { $set: { isFavorite: req.body.isFavorite } },
      { new: true, runValidators: true }
    ).select('_id isFavorite').lean();
    if (!updated) return failure(res, 404, 'RESOURCE_NOT_FOUND', 'This resource is no longer available.');
    return res.status(200).json({
      success: true,
      data: { id: String(updated._id), isFavorite: updated.isFavorite === true },
      message: updated.isFavorite ? 'Resource added to favorites.' : 'Resource removed from favorites.'
    });
  } catch (error) {
    if (process.env.NODE_ENV !== 'test') console.error(`[Project Vault] Resource favorite update failed (${error?.name || 'Error'}).`);
    return failure(res, 503, 'FAVORITE_UPDATE_FAILED', 'The favorite status could not be updated. Please try again.');
  }
}
