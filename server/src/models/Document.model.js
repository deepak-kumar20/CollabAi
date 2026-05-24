const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
      default: 'Untitled',
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    lastEditedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Yjs document state stored as binary (base64-encoded for JSON safety)
    yState: {
      type: Buffer,
      default: null,
    },
    // Plain text snapshot for search / previews
    plainText: {
      type: String,
      default: '',
      maxlength: 100_000,
    },
  },
  { timestamps: true }
);

documentSchema.index({ workspace: 1, updatedAt: -1 });

module.exports = mongoose.model('Document', documentSchema);
