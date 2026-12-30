import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

import Project from '../src/models/project.model.js';
import Folder from '../src/models/folder.model.js';
import Resource from '../src/models/resource.model.js';
import WorkspaceSettings from '../src/models/workspace-settings.model.js';

const sampleObjectId = () => new mongoose.Types.ObjectId();

function hasValidationError(path) {
  return (error) => {
    assert.ok(error instanceof mongoose.Error.ValidationError);
    assert.ok(error.errors[path]);
    return true;
  };
}

test('Project model applies defaults and requires a name', async () => {
  const project = new Project({ name: '  LinkVault  ' });

  assert.equal(project.name, 'LinkVault');
  assert.equal(project.isFavorite, false);
  assert.equal(project.deletedAt, null);
  assert.equal(project.color, '#3B82F6');
  await project.validate();

  const invalidProject = new Project({ description: 'Missing name' });
  await assert.rejects(invalidProject.validate(), hasValidationError('name'));
});

test('Folder model requires a project and supports project-root folders', async () => {
  const folder = new Folder({
    projectId: sampleObjectId(),
    name: '  Research  '
  });

  assert.equal(folder.name, 'Research');
  assert.equal(folder.parentFolderId, null);
  assert.deepEqual(folder.ancestorIds, []);
  await folder.validate();

  const invalidFolder = new Folder({ name: 'Orphan folder' });
  await assert.rejects(invalidFolder.validate(), hasValidationError('projectId'));
});

test('Resource model rejects unsupported resource types', async () => {
  const resource = new Resource({
    projectId: sampleObjectId(),
    type: 'VIDEO',
    title: 'Unsupported'
  });

  await assert.rejects(resource.validate(), hasValidationError('type'));
});

test('Resource model rejects dangerous link schemes', async () => {
  const resource = new Resource({
    projectId: sampleObjectId(),
    type: 'LINK',
    title: 'Unsafe link',
    link: { url: 'javascript:alert(1)' }
  });

  await assert.rejects(resource.validate(), (error) => {
    assert.ok(error.errors['link.url']);
    return true;
  });
});

test('Resource model accepts an HTTP(S) link', async () => {
  const resource = new Resource({
    projectId: sampleObjectId(),
    type: 'LINK',
    title: 'MongoDB documentation',
    link: { url: 'https://www.mongodb.com/docs/' }
  });

  await resource.validate();
});

test('A ready uploaded file requires a private Blob pathname', async () => {
  const resource = new Resource({
    projectId: sampleObjectId(),
    type: 'DOCUMENT',
    title: 'Requirements',
    file: {
      originalFileName: 'requirements.pdf',
      mimeType: 'application/pdf',
      fileSize: 1024,
      uploadStatus: 'READY'
    }
  });

  await assert.rejects(resource.validate(), (error) => {
    assert.ok(error.errors['file.blobPathname']);
    return true;
  });
});

test('Workspace settings default to the system theme and an unused project counter', async () => {
  const settings = new WorkspaceSettings();
  assert.equal(settings.key, 'primary');
  assert.equal(settings.theme, 'system');
  assert.equal(settings.defaultView, 'projects');
  assert.equal(settings.lastProjectNumber, 0);
  await settings.validate();
});

test('Models declare the expected collection indexes', () => {
  const projectIndexes = Project.schema.indexes();
  const folderIndexes = Folder.schema.indexes();
  const resourceIndexes = Resource.schema.indexes();

  assert.ok(projectIndexes.length >= 3);
  assert.ok(folderIndexes.length >= 3);
  assert.ok(resourceIndexes.length >= 3);
});

test('Workspace settings restrict the default landing view', async () => {
  const settings = new WorkspaceSettings({ defaultView: 'unknown' });
  await assert.rejects(settings.validate(), hasValidationError('defaultView'));
});