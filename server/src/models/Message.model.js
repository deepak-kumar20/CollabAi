const mongoose = require("mongoose");

const reactionSchema = new mongoose.Schema(
  {
    emoji: { type: String, required: true, maxlength: 16 },
    users: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { _id: false },
);

const attachmentSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    name: String,
    mimeType: String,
    size: Number,
    kind: String,
    publicId: String,
    storage: String,
  },
  { _id: false },
);

const messageSchema = new mongoose.Schema(
  {
    channel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Channel",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    content: {
      type: String,
      default: "",
      maxlength: 10_000,
    },
    attachments: [attachmentSchema],
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    reactions: [reactionSchema],
    editedAt: { type: Date, default: null },
    deletedAt: { type: Date, default: null },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true },
);

messageSchema.pre("validate", function (next) {
  if (this.deletedAt) return next();
  // Either content or at least one attachment must be present
  const hasText =
    typeof this.content === "string" && this.content.trim().length > 0;
  const hasAttachments =
    Array.isArray(this.attachments) && this.attachments.length > 0;
  if (!hasText && !hasAttachments) {
    return next(
      new Error("Message must have content or at least one attachment"),
    );
  }
  next();
});

messageSchema.index({ channel: 1, createdAt: -1 });

module.exports = mongoose.model("Message", messageSchema);
