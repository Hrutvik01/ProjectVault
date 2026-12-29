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
