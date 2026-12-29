import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource, WorkspaceSettings } from '../models/index.js';
import { validateProjectPayload } from '../validators/project-input.js';

const PROJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function projectResponse(project) {
  return {
    id: String(project._id),
    projectNumber: project.projectNumber,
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

function invalidProjectId(res) {
  return res.status(400).json({
    success: false,
    error: {
      code: 'INVALID_PROJECT_ID',
      message: 'The project identifier is not valid.'
    }
  });
}

function validationFailure(res, errors) {
  return res.status(400).json({
    success: false,
    error: {
      code: 'PROJECT_VALIDATION_FAILED',
      message: errors._form || Object.values(errors)[0] || 'Check the project details and try again.',
      fields: errors
    }
  });
}

function databaseFailure(res, operation, error) {
  if (process.env.NODE_ENV !== 'test') {
    console.error(`[Project Vault] ${operation} failed (${error?.name ?? 'Error'}).`);
  }

  return res.status(503).json({
    success: false,
    error: {
      code: 'PROJECTS_UNAVAILABLE',
      message: 'Your project collection is temporarily unavailable. Please try again.'
    }
  });
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findDuplicateName(name, excludedId = null) {
  const filter = {
    deletedAt: null,
    name: { $regex: `^${escapeRegex(name)}$`, $options: 'i' }
  };
  if (excludedId) filter._id = { $ne: excludedId };
  return Project.exists(filter);
}

/**
 * Allocate project numbers from the existing single workspace settings record.
 * The $inc is atomic, so two simultaneous create requests cannot receive the
 * same number. The $max step also adopts any project numbers that existed
 * before this counter was introduced.
 */
async function allocateProjectNumber() {
  const [highestNumberedProject, activeProjectCount] = await Promise.all([
    Project.findOne({ projectNumber: { $type: 'number' } })
      .sort({ projectNumber: -1 })
      .select('projectNumber')
      .lean(),
    Project.countDocuments({ deletedAt: null })
  ]);

  const baseline = Math.max(
    Number(highestNumberedProject?.projectNumber) || 0,
    Number(activeProjectCount) || 0
  );

  let settings = await WorkspaceSettings.findOne({ key: 'primary' }).select('_id').lean();
  if (!settings) {
    try {
      await WorkspaceSettings.create({ key: 'primary', lastProjectNumber: baseline });
    } catch (error) {
      // Another request may have created the singleton settings document first.
      if (error?.code !== 11000) throw error;
    }
  }

  await WorkspaceSettings.updateOne(
    { key: 'primary' },
    { $max: { lastProjectNumber: baseline } }
  );

  const updatedSettings = await WorkspaceSettings.findOneAndUpdate(
    { key: 'primary' },
    { $inc: { lastProjectNumber: 1 } },
    { new: true }
  ).select('lastProjectNumber').lean();

  if (!Number.isSafeInteger(updatedSettings?.lastProjectNumber) || updatedSettings.lastProjectNumber < 1) {
    throw new Error('Project number allocation did not return a valid number.');
  }

  return updatedSettings.lastProjectNumber;
}

export async function listProjects(_req, res) {
  try {
    await connectToDatabase();

    const [projects, folderStats, resourceStats] = await Promise.all([
      Project.find({ deletedAt: null })
        .select('projectNumber name description icon color isFavorite status progress createdAt updatedAt')
        .sort({ projectNumber: 1, createdAt: 1, _id: 1 })
        .lean(),
      Folder.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$projectId', count: { $sum: 1 }, lastActivity: { $max: '$updatedAt' } } }
      ]),
      Resource.aggregate([
        { $match: { deletedAt: null } },
        { $group: {
          _id: '$projectId',
          count: { $sum: 1 },
          documents: { $sum: { $cond: [{ $eq: ['$type', 'DOCUMENT'] }, 1, 0] } },
          images: { $sum: { $cond: [{ $eq: ['$type', 'IMAGE'] }, 1, 0] } },
          links: { $sum: { $cond: [{ $eq: ['$type', 'LINK'] }, 1, 0] } },
          chats: { $sum: { $cond: [{ $eq: ['$type', 'AI_CHAT'] }, 1, 0] } },
          archives: { $sum: { $cond: [{ $eq: ['$type', 'ARCHIVE'] }, 1, 0] } },
          notes: { $sum: { $cond: [{ $eq: ['$type', 'NOTE'] }, 1, 0] } },
          lastActivity: { $max: '$updatedAt' }
        } }
      ])
    ]);

    const foldersByProject = new Map(folderStats.map((item) => [String(item._id), item]));
    const resourcesByProject = new Map(resourceStats.map((item) => [String(item._id), item]));
    const resourceKeys = ['documents', 'images', 'links', 'chats', 'archives', 'notes'];

    const data = projects.map((project, index) => {
      const id = String(project._id);
      const folders = foldersByProject.get(id);
      const resources = resourcesByProject.get(id);
      const resourceCounts = Object.fromEntries(resourceKeys.map((key) => [key, Number(resources?.[key]) || 0]));
      const activityDates = [project.updatedAt, folders?.lastActivity, resources?.lastActivity]
        .filter((value) => value && Number.isFinite(new Date(value).getTime()))
        .map((value) => new Date(value));
      const lastActivity = activityDates.length
        ? new Date(Math.max(...activityDates.map((value) => value.getTime())))
        : (project.createdAt || null);

      return {
        ...projectResponse(project),
        projectNumber: Number.isInteger(project.projectNumber) && project.projectNumber > 0
          ? project.projectNumber
          : index + 1,
        folderCount: folders?.count || 0,
        resourceCount: resources?.count || 0,
        resourceCounts,
        lastActivity
      };
    });

    return res.status(200).json({
      success: true,
      data: {
        projects: data,
        totalProjects: data.length,
        totalFolders: data.reduce((sum, project) => sum + project.folderCount, 0),
        totalResources: data.reduce((sum, project) => sum + project.resourceCount, 0)
      }
    });
  } catch (error) {
    return databaseFailure(res, 'Project list', error);
  }
}

export async function createProject(req, res) {
  const validation = validateProjectPayload(req.body);
  if (!validation.valid) return validationFailure(res, validation.errors);

  try {
    await connectToDatabase();

    if (await findDuplicateName(validation.values.name)) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'PROJECT_NAME_EXISTS',
          message: 'A project with this name already exists.'
        }
      });
    }

    const projectNumber = await allocateProjectNumber();
    const project = await Project.create({ ...validation.values, projectNumber });

    return res.status(201).json({
      success: true,
      data: { project: projectResponse(project) },
      message: 'Project created successfully.'
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        error: { code: 'PROJECT_CONFLICT', message: 'Project numbering changed. Please try again.' }
      });
    }
    return databaseFailure(res, 'Project creation', error);
  }
}

export async function updateProject(req, res) {
  if (!PROJECT_ID_PATTERN.test(String(req.params.projectId || ''))) return invalidProjectId(res);

  const validation = validateProjectPayload(req.body, { partial: true });
  if (!validation.valid) return validationFailure(res, validation.errors);

  try {
    await connectToDatabase();

    const project = await Project.findOne({ _id: req.params.projectId, deletedAt: null });
    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROJECT_NOT_FOUND', message: 'This project no longer exists in your workspace.' }
      });
    }

    if (validation.values.name && await findDuplicateName(validation.values.name, project._id)) {
      return res.status(409).json({
        success: false,
        error: { code: 'PROJECT_NAME_EXISTS', message: 'A project with this name already exists.' }
      });
    }

    project.set(validation.values);
    await project.save();

    return res.status(200).json({
      success: true,
      data: { project: projectResponse(project) },
      message: 'Project updated successfully.'
    });
  } catch (error) {
    return databaseFailure(res, 'Project update', error);
  }
}

export async function setProjectFavorite(req, res) {
  if (!PROJECT_ID_PATTERN.test(String(req.params.projectId || ''))) return invalidProjectId(res);
  if (typeof req.body?.isFavorite !== 'boolean') {
    return validationFailure(res, { isFavorite: 'Favorite status must be true or false.' });
  }

  try {
    await connectToDatabase();
    const project = await Project.findOneAndUpdate(
      { _id: req.params.projectId, deletedAt: null },
      { $set: { isFavorite: req.body.isFavorite } },
      { new: true, runValidators: true }
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROJECT_NOT_FOUND', message: 'This project no longer exists in your workspace.' }
      });
    }

    return res.status(200).json({
      success: true,
      data: { project: projectResponse(project) },
      message: req.body.isFavorite ? 'Project added to favorites.' : 'Project removed from favorites.'
    });
  } catch (error) {
    return databaseFailure(res, 'Project favorite update', error);
  }
}

export async function deleteProject(req, res) {
  if (!PROJECT_ID_PATTERN.test(String(req.params.projectId || ''))) return invalidProjectId(res);

  try {
    await connectToDatabase();
    const project = await Project.findOneAndUpdate(
      { _id: req.params.projectId, deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { new: true }
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        error: { code: 'PROJECT_NOT_FOUND', message: 'This project no longer exists in your workspace.' }
      });
    }

    return res.status(200).json({
      success: true,
      data: { id: String(project._id), deletedAt: project.deletedAt },
      message: 'Project moved out of your active workspace.'
    });
  } catch (error) {
    return databaseFailure(res, 'Project deletion', error);
  }
}
