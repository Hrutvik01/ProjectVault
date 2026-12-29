import mongoose from 'mongoose';

const { Schema } = mongoose;

const fileMetadataSchema = new Schema({
  originalFileName: { type: String, trim: true, maxlength: 255 },
  blobPathname: { type: String, trim: true, maxlength: 1024 },
  blobUrl: { type: String, trim: true, maxlength: 2048 },
  mimeType: { type: String, trim: true, maxlength: 150 },
  fileSize: { type: Number, min: 1 },
  checksum: { type: String, match: /^[a-fA-F0-9]{64}$/ },
  uploadStatus: {
    type: String,
    enum: ['PENDING', 'UPLOADING', 'VERIFYING', 'READY', 'FAILED', 'DELETING'],
    default: 'PENDING'
  }
}, { _id: false, strict: 'throw' });

const linkSchema = new Schema({
  url: { type: String, trim: true, maxlength: 2048 },
  domain: { type: String, trim: true, lowercase: true, maxlength: 255 }
}, { _id: false, strict: 'throw' });

const aiChatSchema = new Schema({
  platform: {
    type: String,
    enum: ['CHATGPT', 'CLAUDE', 'GEMINI', 'OTHER']
  },
  conversationUrl: { type: String, trim: true, maxlength: 2048 }
}, { _id: false, strict: 'throw' });

const noteSchema = new Schema({
  content: { type: String, default: '' },
  contentFormat: {
    type: String,
    enum: ['PLAIN_TEXT', 'MARKDOWN'],
    default: 'MARKDOWN'
  }
}, { _id: false, strict: 'throw' });

const resourceSchema = new Schema({
  projectId: {
    type: Schema.Types.ObjectId,
    ref: 'Project',
    required: [true, 'A resource must belong to a project.']
  },
  folderId: {
    type: Schema.Types.ObjectId,
    ref: 'Folder',
    default: null
  },
  type: {
    type: String,
    required: [true, 'Resource type is required.'],
    enum: ['DOCUMENT', 'IMAGE', 'LINK', 'AI_CHAT', 'ARCHIVE', 'NOTE']
  },
  title: {
    type: String,
    required: [true, 'Resource title is required.'],
    trim: true,
    minlength: 1,
    maxlength: 200
  },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  tags: {
    type: [{ type: String, trim: true, maxlength: 40 }],
    default: []
  },
  isFavorite: { type: Boolean, default: false },
  file: { type: fileMetadataSchema, default: undefined },
  link: { type: linkSchema, default: undefined },
  aiChat: { type: aiChatSchema, default: undefined },
  note: { type: noteSchema, default: undefined },
  deletedAt: { type: Date, default: null }
}, {
  collection: 'resources',
  timestamps: true,
  strict: 'throw',
  versionKey: '__v'
});

function isHttpUrl(value) {
  if (typeof value !== 'string' || value.length === 0) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

resourceSchema.pre('validate', function validateResourceShape() {
  if (this.type === 'DOCUMENT' || this.type === 'IMAGE' || this.type === 'ARCHIVE') {
    if (!this.file?.originalFileName) {
      this.invalidate('file.originalFileName', 'Original filename is required for uploaded files.');
    }
    if (!this.file?.mimeType) {
      this.invalidate('file.mimeType', 'MIME type is required for uploaded files.');
    }
    if (!Number.isFinite(this.file?.fileSize) || this.file.fileSize < 1) {
      this.invalidate('file.fileSize', 'A positive file size is required for uploaded files.');
    }
    if (this.file?.uploadStatus === 'READY' && !this.file?.blobPathname) {
      this.invalidate('file.blobPathname', 'A verified Blob pathname is required for ready files.');
    }
  }

  if (this.type === 'LINK' && !isHttpUrl(this.link?.url)) {
    this.invalidate('link.url', 'Links must use a valid HTTP or HTTPS URL.');
  }

  if (this.type === 'AI_CHAT') {
    if (!this.aiChat?.platform) {
      this.invalidate('aiChat.platform', 'Select an AI conversation platform.');
    }
    if (!isHttpUrl(this.aiChat?.conversationUrl)) {
      this.invalidate('aiChat.conversationUrl', 'AI conversation URLs must use HTTP or HTTPS.');
    }
  }
});

resourceSchema.index({ projectId: 1, folderId: 1, type: 1, deletedAt: 1, createdAt: -1 });
resourceSchema.index({ projectId: 1, isFavorite: 1, deletedAt: 1, updatedAt: -1 });
resourceSchema.index({ projectId: 1, tags: 1 });

const Resource = mongoose.models.Resource || mongoose.model('Resource', resourceSchema);

export default Resource;
