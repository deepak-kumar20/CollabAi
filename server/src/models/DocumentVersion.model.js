const mongoose = require('mongoose');

const documentVersionSchema = new mongoose.Schema(
  {
    document: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Document',
      required: true,
      index: true,
    },
    yState: {
      type: Buffer,
      required: true,
    },
    plainText: {
      type: String,
      default: '',
    },
    savedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

documentVersionSchema.index({ document: 1, createdAt: -1 });

module.exports = mongoose.model('DocumentVersion', documentVersionSchema);
