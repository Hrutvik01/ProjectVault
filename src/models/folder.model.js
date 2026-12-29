import mongoose from 'mongoose';

const { Schema } = mongoose;

const folderSchema = new Schema({
  projectId: {
    type: Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'A folder must belong to a project.'],
    index: true
  },
  name: {
    type: String,
    required: [true, 'Folder name is required.'],
    trim: true,
    minlength: 1,
    maxlength: 120
  },
  parentFolderId: {
    type: Schema.Types.ObjectId,
    ref: 'Folder',
    default: null
  },
  ancestorIds: [{
    type: Schema.Types.ObjectId,
    ref: 'Folder'
  }],
  deletedAt: {
    type: Date,
    default: null
  }
}, {
  collection: 'folders',
  timestamps: true,
  strict: 'throw',
  versionKey: '__v'
});

folderSchema.index({ projectId: 1, parentFolderId: 1, deletedAt: 1, updatedAt: -1 });
folderSchema.index({ ancestorIds: 1 });

const Folder = mongoose.models.Folder || mongoose.model('Folder', folderSchema);

export default Folder;
