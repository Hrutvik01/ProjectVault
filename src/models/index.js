import Project from './project.model.js';
import Folder from './folder.model.js';
import Resource from './resource.model.js';
import WorkspaceSettings from './workspace-settings.model.js';
import WorkspaceSecurity from './workspace-security.model.js';

export { Project, Folder, Resource, WorkspaceSettings, WorkspaceSecurity };
export const applicationModels = [
  Project,
  Folder,
  Resource,
  WorkspaceSettings,
  WorkspaceSecurity
];
