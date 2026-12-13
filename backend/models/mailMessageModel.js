const mongoose = require("mongoose");

const recipientSchema = new mongoose.Schema(
  {
    name: { type: String, trim: true, default: "" },
    email: { type: String, required: true, trim: true, lowercase: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
  },
  { _id: false }
);

const attachmentSchema = new mongoose.Schema({
  filename: { type: String, required: true, trim: true },
  originalName: { type: String, required: true, trim: true },
  mimeType: { type: String, required: true, trim: true },
  size: { type: Number, required: true, min: 0 },
  storagePath: { type: String, required: true, trim: true },
});

const mailMessageSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Organization",
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    fromName: { type: String, trim: true, default: "" },
    fromEmail: { type: String, trim: true, lowercase: true, default: "" },
    to: [recipientSchema],
    cc: [recipientSchema],
    bcc: [recipientSchema],
    subject: { type: String, trim: true, maxlength: 250, default: "" },
    bodyHtml: { type: String, default: "" },
    bodyText: { type: String, default: "" },
    signature: { type: String, trim: true, maxlength: 1000, default: "" },
    attachments: [attachmentSchema],
    folder: {
      type: String,
      enum: ["inbox", "sent", "drafts", "scheduled", "archive", "spam", "trash"],
      default: "inbox",
      index: true,
    },
    previousFolder: {
      type: String,
      enum: ["inbox", "sent", "drafts", "scheduled", "archive", null],
      default: null,
    },
    isStarred: { type: Boolean, default: false, index: true },
    isRead: { type: Boolean, default: false, index: true },
    scheduledAt: { type: Date, default: null, index: true },
    sentAt: { type: Date, default: null },
    deliveryStatus: {
      type: String,
      enum: ["draft", "scheduled", "sending", "sent", "partial", "failed", "internal"],
      default: "draft",
    },
    deliveryError: { type: String, trim: true, default: "" },
    externalRecipients: [{ type: String, trim: true, lowercase: true }],
    acceptedRecipients: [{ type: String, trim: true, lowercase: true }],
    rejectedRecipients: [{ type: String, trim: true, lowercase: true }],
    providerMessageId: { type: String, trim: true, default: "" },
    inReplyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MailMessage",
      default: null,
    },
    threadId: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

mailMessageSchema.index({ organization: 1, owner: 1, folder: 1, createdAt: -1 });
mailMessageSchema.index({ organization: 1, owner: 1, isStarred: 1, folder: 1, createdAt: -1 });
mailMessageSchema.index({ folder: 1, deliveryStatus: 1, scheduledAt: 1 });

module.exports =
  mongoose.models.MailMessage || mongoose.model("MailMessage", mailMessageSchema);
