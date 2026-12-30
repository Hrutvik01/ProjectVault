import mongoose from 'mongoose';

const { Schema } = mongoose;

const workspaceSettingsSchema = new Schema({
  key: {
    type: String,
    required: true,
    enum: ['primary'],
    unique: true,
    default: 'primary'
  },
  theme: {
    type: String,
    enum: ['light', 'dark', 'system'],
    default: 'system'
  },
  defaultView: {
    type: String,
    enum: ['projects', 'recent', 'favorites'],
    default: 'projects'
  },
  // Monotonic project number counter. It lives in the existing workspace
  // settings document, so no additional collection or Atlas index is needed.
  lastProjectNumber: {
    type: Number,
    min: 0,
    default: 0,
    validate: Number.isSafeInteger
  }
}, {
  collection: 'workspacesettings',
  timestamps: true,
  strict: 'throw',
  versionKey: '__v'
});

const WorkspaceSettings = mongoose.models.WorkspaceSettings
  || mongoose.model('WorkspaceSettings', workspaceSettingsSchema);

export default WorkspaceSettings;
