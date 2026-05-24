const mongoose = require('mongoose');

const CHANNEL_TYPES = ['channel', 'dm'];

const channelSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: CHANNEL_TYPES,
      default: 'channel',
    },
    name: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    isPrivate: {
      type: Boolean,
      default: false,
    },
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    lastMessageAt: Date,
  },
  { timestamps: true }
);

channelSchema.index({ workspace: 1, members: 1 });
channelSchema.index({ workspace: 1, type: 1, name: 1 });

channelSchema.methods.hasMember = function (userId) {
  const id = userId.toString();
  return this.members.some((m) => m.toString() === id);
};

channelSchema.statics.TYPES = CHANNEL_TYPES;

module.exports = mongoose.model('Channel', channelSchema);
