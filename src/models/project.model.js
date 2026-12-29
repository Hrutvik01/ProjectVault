import mongoose from 'mongoose';

const { Schema } = mongoose;

const projectSchema = new Schema({
  projectNumber: {
    type: Number,
    min: 1,
    unique: true,
    sparse: true
  },
  name: {
    type: String,
    required: [true, 'Project name is required.'],
    trim: true,
    minlength: 1,
    maxlength: 120
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ''
  },
  icon: {
    type: String,
    trim: true,
    maxlength: 80,
    default: 'folder'
  },
  color: {
    type: String,
    trim: true,
    match: /^#(?:[0-9a-fA-F]{3}){1,2}$/,
    default: '#3B82F6'
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'ON_HOLD', 'COMPLETED'],
    default: 'ACTIVE'
  },
  progress: {
    type: Number,
    min: 0,
    max: 100,
    default: 0
  },
  isFavorite: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  collection: 'projects',
  timestamps: true,
  strict: 'throw',
  versionKey: '__v'
});

projectSchema.index({ deletedAt: 1, updatedAt: -1 });
projectSchema.index({ isFavorite: 1, deletedAt: 1, updatedAt: -1 });

const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);

export default Project;
