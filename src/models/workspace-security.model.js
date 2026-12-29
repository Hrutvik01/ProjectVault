import mongoose from 'mongoose';

const { Schema } = mongoose;

const workspaceSecuritySchema = new Schema({
  key: {
    type: String,
    required: true,
    enum: ['primary'],
    unique: true,
    default: 'primary'
  },
  pinHash: {
    type: String,
    required: true,
    select: false,
    maxlength: 512
  },
  failedAttempts: {
    type: Number,
    min: 0,
    default: 0
  },
  lockedUntil: {
    type: Date,
    default: null
  },
  lastLoginAt: {
    type: Date,
    default: null
  },
  pinChangedAt: {
    type: Date,
    default: null
  }
}, {
  collection: 'workspacesecurity',
  timestamps: true,
  strict: 'throw',
  versionKey: '__v'
});


const WorkspaceSecurity = mongoose.models.WorkspaceSecurity
  || mongoose.model('WorkspaceSecurity', workspaceSecuritySchema);

export default WorkspaceSecurity;
