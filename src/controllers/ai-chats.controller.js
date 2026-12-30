import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';
import {
  normalizeAiChatFolderId,
  validateAiChatInput
} from '../validators/ai-chat-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;
const CHAT_ID_PATTERN = /^[a-f\d]{24}$/i;
const PLATFORM_LABELS = Object.freeze({
  CHATGPT: 'ChatGPT',
  CLAUDE: 'Claude',
  GEMINI: 'Gemini',
  OTHER: 'Other'
});

function failure(res, status, code, message, extra = {}) {
  return res.status(status).json({ success: false, error: { code, message, ...extra } });
}

function isValidId(value, pattern) {
  return typeof value === 'string' && pattern.test(value);
}

function logFailure(operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    // Do not log conversation URLs, credentials, session values, or request bodies.
    console.error(`[Project Vault] ${operation} failed (${error?.name || 'Error'}).`);
  }
}

function validationFailure(res, errors) {
  return failure(res, 400, 'AI_CHAT_VALIDATION_FAILED',
    Object.values(errors)[0] || 'Check the conversation details and try again.', { fields: errors });
}

function chatDto(resource, folderPath = '') {
  const platform = resource.aiChat?.platform || 'OTHER';
  let domain = '';
  try { domain = new URL(resource.aiChat?.conversationUrl || '').hostname.toLowerCase(); } catch { /* Legacy malformed values are displayed without a domain. */ }
  return {
    id: String(resource._id),
    projectId: String(resource.projectId),
    folderId: resource.folderId ? String(resource.folderId) : null,
    folderPath,
    type: 'AI_CHAT',
    isFavorite: resource.isFavorite === true,
    title: resource.title,
    description: resource.description || '',
    platform,
    platformLabel: PLATFORM_LABELS[platform] || 'Other',
    conversationUrl: resource.aiChat?.conversationUrl || '',
    domain,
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

export async function listProjectAiChats(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }

  const requestedFolder = typeof req.query.folderId === 'string' ? req.query.folderId : 'all';
  let folderFilter = null;
  if (requestedFolder !== 'all') {
    const normalized = normalizeAiChatFolderId(requestedFolder);
    if (!normalized.valid) return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
    folderFilter = normalized.folderId;
  }

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) {
      return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available in your active workspace.');
    }

    const query = { projectId, type: 'AI_CHAT', deletedAt: null };
    if (requestedFolder !== 'all') {
      if (folderFilter && !(await Folder.exists({ _id: folderFilter, projectId, deletedAt: null }))) {
        return failure(res, 404, 'FOLDER_NOT_FOUND', 'This folder is not available in this project.');
      }
      query.folderId = folderFilter;
    }

    const [chats, folderPaths, totalChats] = await Promise.all([
      Resource.find(query)
        .select('projectId folderId title description aiChat.platform aiChat.conversationUrl isFavorite createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .lean(),
      getFolderPaths(projectId),
      Resource.countDocuments({ projectId, type: 'AI_CHAT', deletedAt: null })
    ]);

    return res.status(200).json({
      success: true,
      data: {
        chats: chats.map((chat) => chatDto(chat, chat.folderId ? folderPaths.get(String(chat.folderId)) || '' : '')),
        totalChats
      }
    });
  } catch (error) {
    logFailure('AI chat list', error);
    return failure(res, 503, 'AI_CHATS_UNAVAILABLE', 'Your saved AI conversations are temporarily unavailable. Please try again.');
  }
}

export async function createProjectAiChat(req, res) {
  const projectId = String(req.params.projectId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) {
    return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  }

  const validation = validateAiChatInput(req.body || {});
  if (!validation.valid) return validationFailure(res, validation.errors);
  const normalizedFolder = normalizeAiChatFolderId(req.body?.folderId);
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
      type: 'AI_CHAT',
      title: validation.values.title,
      description: validation.values.description,
      aiChat: {
        platform: validation.values.platform,
        conversationUrl: validation.values.conversationUrl
      }
    });

    return res.status(201).json({
      success: true,
      data: { chat: chatDto(resource) },
      message: 'AI conversation saved successfully.'
    });
  } catch (error) {
    logFailure('AI chat creation', error);
    return failure(res, 503, 'AI_CHAT_CREATE_FAILED', 'The AI conversation could not be saved. Please try again.');
  }
}

export async function updateProjectAiChat(req, res) {
  const projectId = String(req.params.projectId || '');
  const chatId = String(req.params.chatId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(chatId, CHAT_ID_PATTERN)) return failure(res, 400, 'INVALID_CHAT_ID', 'The conversation identifier is not valid.');

  const body = req.body || {};
  const hasTitle = Object.hasOwn(body, 'title');
  const hasDescription = Object.hasOwn(body, 'description');
  const hasPlatform = Object.hasOwn(body, 'platform');
  const hasConversationUrl = Object.hasOwn(body, 'conversationUrl');
  const hasFolderId = Object.hasOwn(body, 'folderId');
  if (!hasTitle && !hasDescription && !hasPlatform && !hasConversationUrl && !hasFolderId) {
    return failure(res, 400, 'AI_CHAT_UPDATE_EMPTY', 'Provide conversation details or a folder destination to update.');
  }

  const normalizedFolder = hasFolderId ? normalizeAiChatFolderId(body.folderId) : null;
  if (normalizedFolder && !normalizedFolder.valid) {
    return failure(res, 400, 'INVALID_FOLDER_ID', 'The folder identifier is not valid.');
  }

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const resource = await Resource.findOne({ _id: chatId, projectId, type: 'AI_CHAT', deletedAt: null });
    if (!resource) return failure(res, 404, 'AI_CHAT_NOT_FOUND', 'This saved conversation is not available.');

    const validation = validateAiChatInput({
      platform: hasPlatform ? body.platform : resource.aiChat?.platform,
      conversationUrl: hasConversationUrl ? body.conversationUrl : resource.aiChat?.conversationUrl,
      title: hasTitle ? body.title : resource.title,
      description: hasDescription ? body.description : resource.description
    });
    if (!validation.valid) return validationFailure(res, validation.errors);

    if (normalizedFolder?.folderId && !(await Folder.exists({ _id: normalizedFolder.folderId, projectId, deletedAt: null }))) {
      return failure(res, 404, 'FOLDER_NOT_FOUND', 'Choose an active folder in this project.');
    }

    resource.title = validation.values.title;
    resource.description = validation.values.description;
    resource.aiChat = {
      platform: validation.values.platform,
      conversationUrl: validation.values.conversationUrl
    };
    if (normalizedFolder) resource.folderId = normalizedFolder.folderId;
    await resource.save();

    return res.status(200).json({
      success: true,
      data: { chat: chatDto(resource) },
      message: 'AI conversation details updated.'
    });
  } catch (error) {
    logFailure('AI chat update', error);
    return failure(res, 503, 'AI_CHAT_UPDATE_FAILED', 'The saved conversation could not be updated.');
  }
}

export async function softDeleteProjectAiChat(req, res) {
  const projectId = String(req.params.projectId || '');
  const chatId = String(req.params.chatId || '');
  if (!isValidId(projectId, PROJECT_ID_PATTERN)) return failure(res, 400, 'INVALID_PROJECT_ID', 'The project identifier is not valid.');
  if (!isValidId(chatId, CHAT_ID_PATTERN)) return failure(res, 400, 'INVALID_CHAT_ID', 'The conversation identifier is not valid.');

  try {
    await connectToDatabase();
    if (!(await getActiveProject(projectId))) return failure(res, 404, 'PROJECT_NOT_FOUND', 'This project is not available.');
    const resource = await Resource.findOne({ _id: chatId, projectId, type: 'AI_CHAT', deletedAt: null });
    if (!resource) return failure(res, 404, 'AI_CHAT_NOT_FOUND', 'This saved conversation is not available.');
    resource.deletedAt = new Date();
    await resource.save();
    return res.status(200).json({
      success: true,
      data: { id: String(resource._id), deletedAt: resource.deletedAt },
      message: 'AI conversation moved to deleted items.'
    });
  } catch (error) {
    logFailure('AI chat deletion', error);
    return failure(res, 503, 'AI_CHAT_DELETE_FAILED', 'The saved conversation could not be removed.');
  }
}
