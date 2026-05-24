const mongoose = require('mongoose');

const uploadSchema = new mongoose.Schema(
  {
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    url: { type: String, required: true },
    publicId: { type: String, default: '' }, // cloudinary public_id; empty for local files
    name: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    kind: {
      type: String,
      enum: ['image', 'video', 'audio', 'pdf', 'document', 'other'],
      default: 'other',
    },
    storage: { type: String, enum: ['cloudinary', 'local'], required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Upload', uploadSchema);
