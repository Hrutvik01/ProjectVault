import { connectToDatabase } from '../database/connection.js';
import { Folder, Project, Resource } from '../models/index.js';

export async function listProjects(_req, res) {
  try {
    await connectToDatabase();

    const [projects, folderCounts, resourceCounts] = await Promise.all([
      Project.find({ deletedAt: null })
        .select('projectNumber name description icon color isFavorite createdAt updatedAt')
        .sort({ projectNumber: 1, createdAt: 1, _id: 1 })
        .lean(),
      Folder.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$projectId', count: { $sum: 1 } } }
      ]),
      Resource.aggregate([
        { $match: { deletedAt: null } },
        { $group: { _id: '$projectId', count: { $sum: 1 } } }
      ])
    ]);

    const foldersByProject = new Map(folderCounts.map((item) => [String(item._id), item.count]));
    const resourcesByProject = new Map(resourceCounts.map((item) => [String(item._id), item.count]));

    const data = projects.map((project, index) => {
      const id = String(project._id);
      return {
        id,
        projectNumber: Number.isInteger(project.projectNumber) && project.projectNumber > 0
          ? project.projectNumber
          : index + 1,
        name: project.name,
        description: project.description || '',
        icon: project.icon || 'folder',
        color: project.color || '#91A7B4',
        isFavorite: project.isFavorite === true,
        folderCount: foldersByProject.get(id) || 0,
        resourceCount: resourcesByProject.get(id) || 0,
        createdAt: project.createdAt || null,
        updatedAt: project.updatedAt || null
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
    if (process.env.NODE_ENV !== 'test') {
      console.error(`[Project Vault] Project list failed (${error?.name ?? 'Error'}).`);
    }

    return res.status(503).json({
      success: false,
      error: {
        code: 'PROJECTS_UNAVAILABLE',
        message: 'Your project collection is temporarily unavailable. Please try again.'
      }
    });
  }
}
