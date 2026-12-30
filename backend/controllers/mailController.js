const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const MailMessage = require("../models/mailMessageModel");
const User = require("../models/userModel");
const asyncHandler = require("../utils/asyncHandler");
const { sendEmail, getSmtpStatus } = require("../utils/emailService");
const { getUserRoleCode } = require("../middleware/authMiddleware");
const { createNotification } = require("../utils/notificationHelper");
const logger = require("../utils/logger");

const MAIL_UPLOAD_DIR = path.resolve(__dirname, "..", "uploads", "mail");
const MAX_RECIPIENTS = 25;
const MAX_ATTACHMENTS = 5;
const EMAIL_REGEX = /^[^\s@<>()[\]\\,;:\"]+@[^\s@<>()[\]\\,;:\"]+\.[^\s@<>()[\]\\,;:\"]+$/;
const EXTERNAL_MAIL_ROLES = new Set(["superadmin", "super_admin", "admin", "hr", "manager"]);

const ensureMailUploadDir = () => {
  if (!fs.existsSync(MAIL_UPLOAD_DIR)) {
    fs.mkdirSync(MAIL_UPLOAD_DIR, { recursive: true });
  }
};

const sanitizeMailHtml = (raw = "") => {
  let html = String(raw || "");
  html = html.replace(/<\s*(script|iframe|object|embed|style|link|meta|base|form|svg)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "");
  html = html.replace(/<\s*(script|iframe|object|embed|style|link|meta|base|form|svg)[^>]*\/?>/gi, "");
  html = html.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  html = html.replace(/(href|src)\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi, '$1="#"');
  return html.trim();
};

const htmlToText = (html = "") =>
  String(html || "")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\/\s*(p|div|li|h[1-6]|blockquote)\s*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const escapeHtml = (value = "") =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const parseRecipients = (input) => {
  if (!input) return [];
  let items = input;
  if (typeof input === "string") {
    const trimmed = input.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        items = JSON.parse(trimmed);
      } catch {
        items = trimmed.split(",");
      }
    } else {
      items = trimmed.split(",");
    }
  }
  if (!Array.isArray(items)) return [];

  const seen = new Set();
  const out = [];
  for (const item of items) {
    const email = String(typeof item === "string" ? item : item?.email || "").trim().toLowerCase();
    if (!email) continue;
    if (/[\r\n]/.test(email) || !EMAIL_REGEX.test(email)) {
      throw Object.assign(new Error(`Invalid email address: ${email.slice(0, 64)}`), { statusCode: 400 });
    }
    if (seen.has(email)) continue;
    seen.add(email);
    const name = typeof item === "object" && item?.name ? String(item.name).replace(/[\r\n]/g, " ").trim().slice(0, 120) : "";
    out.push({ email, name });
  }
  return out;
};

const formatRecipientList = (list = []) =>
  list.map((r) => (r.name ? `"${String(r.name).replace(/["\r\n]/g, "")}" <${r.email}>` : r.email)).join(", ");

const serializeMail = (doc) => {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  obj.attachments = (obj.attachments || []).map((att) => ({
    _id: String(att._id),
    originalName: att.originalName,
    mimeType: att.mimeType,
    size: att.size,
    downloadUrl: `/api/mail/${obj._id}/attachments/${att._id}`,
  }));
  return obj;
};

const buildAttachmentsFromFiles = (files = []) =>
  files.map((file) => ({
    filename: file.filename,
    originalName: String(file.originalname || "attachment").replace(/[\r\n]/g, "_").slice(0, 180),
    mimeType: file.mimetype || "application/octet-stream",
    size: Number(file.size || 0),
    storagePath: path.resolve(file.path),
  }));

const cleanupUnreferencedFiles = async (storagePaths = []) => {
  for (const filePath of storagePaths) {
    if (!filePath) continue;
    const resolved = path.resolve(filePath);
    if (!resolved.startsWith(MAIL_UPLOAD_DIR)) continue;
    const stillUsed = await MailMessage.exists({ "attachments.storagePath": resolved });
    if (!stillUsed && fs.existsSync(resolved)) {
      fs.promises.unlink(resolved).catch(() => {});
    }
  }
};

const enrichAndPartitionRecipients = async (organizationId, { to, cc, bcc }) => {
  const allEmails = [...new Set([...to, ...cc, ...bcc].map((r) => r.email))];
  if (allEmails.length > MAX_RECIPIENTS) {
    throw Object.assign(new Error(`Maximum ${MAX_RECIPIENTS} recipients allowed per email.`), { statusCode: 400 });
  }

  const orgUsers = allEmails.length
    ? await User.find({
        organization: organizationId,
        isActive: { $ne: false },
        isSystemBot: { $ne: true },
        email: { $in: allEmails },
      })
        .select("_id name email")
        .lean()
    : [];

  const userByEmail = new Map(orgUsers.map((u) => [String(u.email).toLowerCase(), u]));
  const enrich = (list) =>
    list.map((r) => {
      const user = userByEmail.get(r.email);
      return {
        email: r.email,
        name: user?.name || r.name || "",
        userId: user?._id || null,
      };
    });

  const enrichedTo = enrich(to);
  const enrichedCc = enrich(cc);
  const enrichedBcc = enrich(bcc);
  const externalEmails = allEmails.filter((email) => !userByEmail.has(email));

  return { to: enrichedTo, cc: enrichedCc, bcc: enrichedBcc, userByEmail, externalEmails };
};

const deliverInternalCopies = async ({ sentDoc, to, cc, bcc, userByEmail, io }) => {
  const createdIds = new Set();
  const basePayload = {
    organization: sentDoc.organization,
    sender: sentDoc.sender,
    fromName: sentDoc.fromName,
    fromEmail: sentDoc.fromEmail,
    to,
    cc,
    subject: sentDoc.subject,
    bodyHtml: sentDoc.bodyHtml,
    bodyText: sentDoc.bodyText,
    signature: sentDoc.signature,
    attachments: (sentDoc.attachments || []).map((a) => ({
      filename: a.filename,
      originalName: a.originalName,
      mimeType: a.mimeType,
      size: a.size,
      storagePath: a.storagePath,
    })),
    folder: "inbox",
    isRead: false,
    isStarred: false,
    sentAt: sentDoc.sentAt || new Date(),
    deliveryStatus: "internal",
    inReplyTo: sentDoc.inReplyTo || null,
    threadId: sentDoc.threadId || String(sentDoc._id),
  };

  // Deliver to To and Cc recipients with Bcc stripped completely.
  for (const recipient of [...to, ...cc]) {
    const user = userByEmail.get(recipient.email);
    if (!user) continue;
    const uid = String(user._id);
    if (createdIds.has(uid)) continue;
    createdIds.add(uid);
    const inboxDoc = await MailMessage.create({
      ...basePayload,
      owner: user._id,
      bcc: [],
    });
    if (io) {
      io.to(`user_${uid}`).emit("mail:new", serializeMail(inboxDoc));
    }
    await createNotification({
      recipientId: user._id,
      io,
      title: `New mail: ${sentDoc.subject || "(No subject)"}`,
      message: `${sentDoc.fromName || sentDoc.fromEmail} sent you a message.`,
      type: "system",
      relatedId: inboxDoc._id,
      relatedModel: "MailMessage",
    }).catch(() => {});
  }

  // Deliver to each Bcc recipient individually; they see only themselves in Bcc.
  for (const recipient of bcc) {
    const user = userByEmail.get(recipient.email);
    if (!user) continue;
    const uid = String(user._id);
    if (createdIds.has(uid)) continue;
    createdIds.add(uid);
    const inboxDoc = await MailMessage.create({
      ...basePayload,
      owner: user._id,
      bcc: [recipient],
    });
    if (io) {
      io.to(`user_${uid}`).emit("mail:new", serializeMail(inboxDoc));
    }
    await createNotification({
      recipientId: user._id,
      io,
      title: `New mail: ${sentDoc.subject || "(No subject)"}`,
      message: `${sentDoc.fromName || sentDoc.fromEmail} sent you a message.`,
      type: "system",
      relatedId: inboxDoc._id,
      relatedModel: "MailMessage",
    }).catch(() => {});
  }
};

const sendExternalSmtp = async (sentDoc) => {
  const externalSet = new Set(sentDoc.externalRecipients || []);
  const extTo = (sentDoc.to || []).filter((r) => externalSet.has(r.email));
  const extCc = (sentDoc.cc || []).filter((r) => externalSet.has(r.email));
  const extBcc = (sentDoc.bcc || []).filter((r) => externalSet.has(r.email));

  if (!extTo.length && !extCc.length && !extBcc.length) {
    sentDoc.deliveryStatus = "internal";
    sentDoc.deliveryError = "";
    await sentDoc.save();
    return { deliveryOk: true };
  }

  const sigHtml = sentDoc.signature
    ? `<br><div style="margin-top:16px;padding-top:12px;border-top:1px solid #e5e7eb;color:#667085;font-size:13px;">${escapeHtml(sentDoc.signature).replace(/\n/g, "<br>")}</div>`
    : "";
  const fullHtml = `${sentDoc.bodyHtml || escapeHtml(sentDoc.bodyText || "").replace(/\n/g, "<br>")}${sigHtml}`;
  const fullText = `${sentDoc.bodyText || ""}${sentDoc.signature ? `\n\n--\n${sentDoc.signature}` : ""}`.trim();

  const mailAttachments = (sentDoc.attachments || [])
    .filter((a) => a.storagePath && fs.existsSync(a.storagePath))
    .map((a) => ({
      filename: a.originalName,
      path: a.storagePath,
      contentType: a.mimeType,
    }));

  try {
    const info = await sendEmail({
      ...(extTo.length ? { to: formatRecipientList(extTo) } : {}),
      ...(extCc.length ? { cc: formatRecipientList(extCc) } : {}),
      ...(extBcc.length ? { bcc: formatRecipientList(extBcc) } : {}),
      replyTo: sentDoc.fromEmail || undefined,
      subject: sentDoc.subject,
      html: fullHtml,
      text: fullText,
      attachments: mailAttachments,
    });

    sentDoc.acceptedRecipients = info.accepted || [];
    sentDoc.rejectedRecipients = info.rejected || [];
    sentDoc.providerMessageId = info.messageId || "";

    if (info.rejected.length > 0 && info.accepted.length === 0) {
      sentDoc.deliveryStatus = "failed";
      sentDoc.deliveryError = `Mail server rejected recipient(s): ${info.rejected.join(", ")}`;
      await sentDoc.save();
      return { deliveryOk: false, error: sentDoc.deliveryError };
    }

    if (info.rejected.length > 0) {
      sentDoc.deliveryStatus = "partial";
      sentDoc.deliveryError = `Some recipients were rejected: ${info.rejected.join(", ")}`;
      await sentDoc.save();
      return { deliveryOk: false, error: sentDoc.deliveryError };
    }

    sentDoc.deliveryStatus = "sent";
    sentDoc.deliveryError = "";
    await sentDoc.save();
    return { deliveryOk: true };
  } catch (error) {
    const notConfigured = /not configured|missing or placeholder/i.test(String(error.message || ""));
    sentDoc.deliveryStatus = notConfigured ? "partial" : "failed";
    sentDoc.deliveryError = error.message || "External email delivery failed.";
    sentDoc.rejectedRecipients = [...new Set([...(sentDoc.rejectedRecipients || []), ...externalSet])];
    await sentDoc.save();
    return { deliveryOk: false, error: sentDoc.deliveryError };
  }
};

const processDueScheduledMails = async ({ organizationId, ownerId, io } = {}) => {
  const baseQuery = {
    folder: "scheduled",
    deliveryStatus: "scheduled",
    scheduledAt: { $lte: new Date() },
    ...(organizationId ? { organization: organizationId } : {}),
    ...(ownerId ? { owner: ownerId } : {}),
  };

  for (;;) {
    const due = await MailMessage.findOneAndUpdate(
      baseQuery,
      { $set: { folder: "sent", deliveryStatus: "sending", sentAt: new Date(), isRead: true } },
      { new: true }
    );
    if (!due) break;

    try {
      const { to, cc, bcc, userByEmail } = await enrichAndPartitionRecipients(due.organization, {
        to: due.to || [],
        cc: due.cc || [],
        bcc: due.bcc || [],
      });
      await deliverInternalCopies({ sentDoc: due, to, cc, bcc, userByEmail, io });
      await sendExternalSmtp(due);
    } catch (error) {
      logger.error(`Scheduled mail dispatch failed (${due._id}): ${error.message}`);
      due.deliveryStatus = "failed";
      due.deliveryError = error.message || "Scheduled delivery failed.";
      await due.save();
    }
  }
};

const getMailCounts = asyncHandler(async (req, res) => {
  await processDueScheduledMails({
    organizationId: req.tenantId,
    ownerId: req.user._id,
    io: req.app.get("io"),
  });

  const base = { organization: req.tenantId, owner: req.user._id };
  const [folderCounts, inboxUnread, starredCount] = await Promise.all([
    MailMessage.aggregate([
      { $match: base },
      { $group: { _id: "$folder", count: { $sum: 1 } } },
    ]),
    MailMessage.countDocuments({ ...base, folder: "inbox", isRead: false }),
    MailMessage.countDocuments({ ...base, isStarred: true, folder: { $nin: ["trash", "spam"] } }),
  ]);

  const map = Object.fromEntries(folderCounts.map((row) => [row._id, row.count]));
  const smtp = getSmtpStatus();

  res.json({
    success: true,
    data: {
      inbox: map.inbox || 0,
      inboxUnread,
      starred: starredCount,
      sent: map.sent || 0,
      drafts: map.drafts || 0,
      scheduled: map.scheduled || 0,
      archive: map.archive || 0,
      spam: map.spam || 0,
      trash: map.trash || 0,
      smtpConfigured: smtp.configured,
    },
  });
});

const getSuggestions = asyncHandler(async (req, res) => {
  const q = String(req.query.search || "").trim();
  const filter = {
    organization: req.tenantId,
    isActive: { $ne: false },
    isSystemBot: { $ne: true },
  };
  if (q) {
    filter.$or = [
      { name: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
      { email: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } },
    ];
  }
  const users = await User.find(filter)
    .select("name email department designation avatar")
    .sort({ name: 1 })
    .limit(50)
    .lean();

  res.json({ success: true, data: users });
});

const listMails = asyncHandler(async (req, res) => {
  await processDueScheduledMails({
    organizationId: req.tenantId,
    ownerId: req.user._id,
    io: req.app.get("io"),
  });

  const folder = String(req.query.folder || "inbox").toLowerCase();
  const allowedFolders = ["inbox", "starred", "sent", "drafts", "scheduled", "archive", "spam", "trash"];
  if (!allowedFolders.includes(folder)) {
    return res.status(400).json({ success: false, message: "Invalid mail folder." });
  }

  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const search = String(req.query.search || "").trim();

  const filter = { organization: req.tenantId, owner: req.user._id };
  if (folder === "starred") {
    filter.isStarred = true;
    filter.folder = { $nin: ["trash", "spam"] };
  } else {
    filter.folder = folder;
  }

  if (search) {
    const regex = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [
      { subject: regex },
      { bodyText: regex },
      { fromName: regex },
      { fromEmail: regex },
      { "to.email": regex },
      { "to.name": regex },
    ];
  }

  const [rows, total] = await Promise.all([
    MailMessage.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    MailMessage.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: rows.map(serializeMail),
    total,
    page,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  });
});

const getMailById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid mail ID." });
  }
  const mail = await MailMessage.findOne({
    _id: req.params.id,
    organization: req.tenantId,
    owner: req.user._id,
  });
  if (!mail) return res.status(404).json({ success: false, message: "Message not found." });

  if (req.query.markRead !== "false" && !mail.isRead) {
    mail.isRead = true;
    await mail.save();
  }

  res.json({ success: true, data: serializeMail(mail) });
});

const saveDraft = asyncHandler(async (req, res) => {
  ensureMailUploadDir();
  const to = parseRecipients(req.body.to);
  const cc = parseRecipients(req.body.cc);
  const bcc = parseRecipients(req.body.bcc);

  const { to: enrichedTo, cc: enrichedCc, bcc: enrichedBcc } = await enrichAndPartitionRecipients(req.tenantId, { to, cc, bcc });

  const subject = String(req.body.subject || "").replace(/[\r\n]/g, " ").trim().slice(0, 250);
  const bodyHtml = sanitizeMailHtml(req.body.bodyHtml || req.body.body || "");
  const bodyText = htmlToText(bodyHtml) || String(req.body.bodyText || "").trim();
  const signature = String(req.body.signature || "").trim().slice(0, 1000);
  const newFiles = buildAttachmentsFromFiles(req.files || []);

  let keepIds = null;
  if (req.body.keepAttachmentIds !== undefined) {
    keepIds = Array.isArray(req.body.keepAttachmentIds)
      ? req.body.keepAttachmentIds.map(String)
      : String(req.body.keepAttachmentIds || "")
          .split(",")
          .map((v) => v.trim())
          .filter(Boolean);
  }

  let draft = null;
  if (req.body.draftId && mongoose.isValidObjectId(req.body.draftId)) {
    draft = await MailMessage.findOne({
      _id: req.body.draftId,
      organization: req.tenantId,
      owner: req.user._id,
      folder: "drafts",
    });
  }

  if (draft) {
    const existing = draft.attachments || [];
    const kept = keepIds ? existing.filter((att) => keepIds.includes(String(att._id))) : existing;
    const removedPaths = existing
      .filter((att) => !kept.some((k) => String(k._id) === String(att._id)))
      .map((att) => att.storagePath);

    if (kept.length + newFiles.length > MAX_ATTACHMENTS) {
      return res.status(400).json({ success: false, message: `Maximum ${MAX_ATTACHMENTS} attachments allowed.` });
    }

    draft.to = enrichedTo;
    draft.cc = enrichedCc;
    draft.bcc = enrichedBcc;
    draft.subject = subject;
    draft.bodyHtml = bodyHtml;
    draft.bodyText = bodyText;
    draft.signature = signature;
    draft.attachments = [...kept, ...newFiles];
    if (req.body.inReplyTo && mongoose.isValidObjectId(req.body.inReplyTo)) {
      draft.inReplyTo = req.body.inReplyTo;
    }
    await draft.save();
    await cleanupUnreferencedFiles(removedPaths);
  } else {
    if (newFiles.length > MAX_ATTACHMENTS) {
      return res.status(400).json({ success: false, message: `Maximum ${MAX_ATTACHMENTS} attachments allowed.` });
    }
    draft = await MailMessage.create({
      organization: req.tenantId,
      owner: req.user._id,
      sender: req.user._id,
      fromName: req.user.name,
      fromEmail: req.user.email,
      to: enrichedTo,
      cc: enrichedCc,
      bcc: enrichedBcc,
      subject,
      bodyHtml,
      bodyText,
      signature,
      attachments: newFiles,
      folder: "drafts",
      isRead: true,
      deliveryStatus: "draft",
      inReplyTo: req.body.inReplyTo && mongoose.isValidObjectId(req.body.inReplyTo) ? req.body.inReplyTo : null,
    });
  }

  res.status(200).json({ success: true, data: serializeMail(draft) });
});

const sendMail = asyncHandler(async (req, res) => {
  ensureMailUploadDir();
  const to = parseRecipients(req.body.to);
  const cc = parseRecipients(req.body.cc);
  const bcc = parseRecipients(req.body.bcc);

  if (!to.length && !cc.length && !bcc.length) {
    return res.status(400).json({ success: false, message: "At least one recipient (To, Cc, or Bcc) is required." });
  }

  const subject = String(req.body.subject || "").replace(/[\r\n]/g, " ").trim().slice(0, 250);
  if (!subject) {
    return res.status(400).json({ success: false, message: "Subject is required." });
  }

  const bodyHtml = sanitizeMailHtml(req.body.bodyHtml || req.body.body || "");
  const bodyText = htmlToText(bodyHtml) || String(req.body.bodyText || "").trim();
  const signature = String(req.body.signature || "").trim().slice(0, 1000);
  const newFiles = buildAttachmentsFromFiles(req.files || []);

  const { to: enrichedTo, cc: enrichedCc, bcc: enrichedBcc, userByEmail, externalEmails } =
    await enrichAndPartitionRecipients(req.tenantId, { to, cc, bcc });

  if (externalEmails.length > 0 && !EXTERNAL_MAIL_ROLES.has(getUserRoleCode(req.user))) {
    return res.status(403).json({
      success: false,
      message: "External email sending is restricted to HR, managers, and administrators.",
    });
  }

  let draft = null;
  if (req.body.draftId && mongoose.isValidObjectId(req.body.draftId)) {
    draft = await MailMessage.findOne({
      _id: req.body.draftId,
      organization: req.tenantId,
      owner: req.user._id,
      folder: "drafts",
    });
  }

  let keptAttachments = [];
  if (draft) {
    const keepIds = req.body.keepAttachmentIds !== undefined
      ? (Array.isArray(req.body.keepAttachmentIds)
          ? req.body.keepAttachmentIds.map(String)
          : String(req.body.keepAttachmentIds || "").split(",").map((v) => v.trim()).filter(Boolean))
      : draft.attachments.map((a) => String(a._id));
    keptAttachments = (draft.attachments || []).filter((att) => keepIds.includes(String(att._id)));
  }

  const allAttachments = [...keptAttachments, ...newFiles];
  if (allAttachments.length > MAX_ATTACHMENTS) {
    return res.status(400).json({ success: false, message: `Maximum ${MAX_ATTACHMENTS} attachments allowed.` });
  }

  if (!bodyText && !allAttachments.length) {
    return res.status(400).json({ success: false, message: "Message body or an attachment is required." });
  }

  let scheduledAt = null;
  if (req.body.scheduledAt) {
    const parsed = new Date(req.body.scheduledAt);
    if (Number.isNaN(parsed.getTime())) {
      return res.status(400).json({ success: false, message: "Invalid scheduled date/time." });
    }
    if (parsed.getTime() > Date.now() + 10000) {
      scheduledAt = parsed;
    }
  }

  const isScheduled = Boolean(scheduledAt);
  const sentDoc = draft || new MailMessage({
    organization: req.tenantId,
    owner: req.user._id,
    sender: req.user._id,
  });

  sentDoc.fromName = req.user.name;
  sentDoc.fromEmail = req.user.email;
  sentDoc.to = enrichedTo;
  sentDoc.cc = enrichedCc;
  sentDoc.bcc = enrichedBcc;
  sentDoc.subject = subject;
  sentDoc.bodyHtml = bodyHtml;
  sentDoc.bodyText = bodyText;
  sentDoc.signature = signature;
  sentDoc.attachments = allAttachments;
  sentDoc.isRead = true;
  sentDoc.inReplyTo = req.body.inReplyTo && mongoose.isValidObjectId(req.body.inReplyTo) ? req.body.inReplyTo : sentDoc.inReplyTo || null;
  sentDoc.externalRecipients = externalEmails;

  if (isScheduled) {
    sentDoc.folder = "scheduled";
    sentDoc.scheduledAt = scheduledAt;
    sentDoc.sentAt = null;
    sentDoc.deliveryStatus = "scheduled";
    sentDoc.deliveryError = "";
    await sentDoc.save();
    return res.status(201).json({
      success: true,
      deliveryOk: true,
      message: `Scheduled for ${scheduledAt.toLocaleString("en-IN")}.`,
      data: serializeMail(sentDoc),
    });
  }

  sentDoc.folder = "sent";
  sentDoc.scheduledAt = null;
  sentDoc.sentAt = new Date();
  sentDoc.deliveryStatus = externalEmails.length ? "sending" : "internal";
  sentDoc.deliveryError = "";
  await sentDoc.save();

  const io = req.app.get("io");
  await deliverInternalCopies({ sentDoc, to: enrichedTo, cc: enrichedCc, bcc: enrichedBcc, userByEmail, io });

  if (externalEmails.length > 0) {
    // SMTP must not delay or undo internal delivery. The persisted sent item
    // carries external recipients and the background attempt updates its status.
    setImmediate(() => sendExternalSmtp(sentDoc).catch(() => {}));
    return res.status(201).json({
      success: true,
      deliveryOk: true,
      message: "Message saved. Internal recipients received it; external delivery is processing.",
      data: serializeMail(sentDoc),
    });
  }

  return res.status(201).json({
    success: true,
    deliveryOk: true,
    message: "Message delivered internally.",
    data: serializeMail(sentDoc),
  });
});

const retryMail = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid mail ID." });
  }
  const mail = await MailMessage.findOne({
    _id: req.params.id,
    organization: req.tenantId,
    owner: req.user._id,
    folder: "sent",
  });
  if (!mail) return res.status(404).json({ success: false, message: "Sent message not found." });
  if (!mail.externalRecipients?.length) {
    return res.status(400).json({ success: false, message: "This message has no external recipients to retry." });
  }
  if (!EXTERNAL_MAIL_ROLES.has(getUserRoleCode(req.user))) {
    return res.status(403).json({
      success: false,
      message: "External email sending is restricted to HR, managers, and administrators.",
    });
  }

  mail.deliveryStatus = "sending";
  mail.deliveryError = "";
  await mail.save();

  const smtpResult = await sendExternalSmtp(mail);
  return res.json({
    success: true,
    deliveryOk: smtpResult.deliveryOk,
    message: smtpResult.deliveryOk ? "External email sent." : smtpResult.error,
    data: serializeMail(mail),
  });
});

const applyFolderAction = (mail, action) => {
  switch (action) {
    case "archive":
      if (mail.folder !== "archive") {
        mail.previousFolder = ["inbox", "sent", "drafts", "scheduled"].includes(mail.folder) ? mail.folder : "inbox";
        mail.folder = "archive";
      }
      break;
    case "unarchive":
      mail.folder = mail.previousFolder || (String(mail.sender) === String(mail.owner) ? "sent" : "inbox");
      mail.previousFolder = null;
      break;
    case "spam":
      if (mail.folder !== "spam") {
        mail.previousFolder = ["inbox", "sent", "drafts", "scheduled", "archive"].includes(mail.folder) ? mail.folder : "inbox";
        mail.folder = "spam";
      }
      break;
    case "notSpam":
      mail.folder = mail.previousFolder || "inbox";
      mail.previousFolder = null;
      break;
    case "trash":
      if (mail.folder !== "trash") {
        mail.previousFolder = ["inbox", "sent", "drafts", "scheduled", "archive"].includes(mail.folder) ? mail.folder : "inbox";
        mail.folder = "trash";
      }
      break;
    case "restore":
      mail.folder = mail.previousFolder || (String(mail.sender) === String(mail.owner) ? "sent" : "inbox");
      mail.previousFolder = null;
      break;
    default:
      break;
  }
};

const updateMail = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid mail ID." });
  }
  const mail = await MailMessage.findOne({
    _id: req.params.id,
    organization: req.tenantId,
    owner: req.user._id,
  });
  if (!mail) return res.status(404).json({ success: false, message: "Message not found." });

  if (typeof req.body.isRead === "boolean") mail.isRead = req.body.isRead;
  if (typeof req.body.isStarred === "boolean") mail.isStarred = req.body.isStarred;
  if (req.body.action) {
    const allowed = ["archive", "unarchive", "spam", "notSpam", "trash", "restore"];
    if (!allowed.includes(req.body.action)) {
      return res.status(400).json({ success: false, message: "Invalid mail action." });
    }
    applyFolderAction(mail, req.body.action);
  }
  await mail.save();
  res.json({ success: true, data: serializeMail(mail) });
});

const bulkUpdateMails = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids.filter((id) => mongoose.isValidObjectId(id)) : [];
  const action = String(req.body.action || "");
  const allowed = ["markRead", "markUnread", "star", "unstar", "archive", "spam", "notSpam", "trash", "restore", "deleteForever"];
  if (!ids.length || !allowed.includes(action)) {
    return res.status(400).json({ success: false, message: "Valid message IDs and bulk action are required." });
  }

  const docs = await MailMessage.find({
    _id: { $in: ids },
    organization: req.tenantId,
    owner: req.user._id,
  });

  if (action === "deleteForever") {
    const paths = docs.flatMap((doc) => (doc.attachments || []).map((a) => a.storagePath));
    await MailMessage.deleteMany({ _id: { $in: docs.map((d) => d._id) }, organization: req.tenantId, owner: req.user._id });
    await cleanupUnreferencedFiles(paths);
    return res.json({ success: true, deletedCount: docs.length });
  }

  for (const doc of docs) {
    if (action === "markRead") doc.isRead = true;
    else if (action === "markUnread") doc.isRead = false;
    else if (action === "star") doc.isStarred = true;
    else if (action === "unstar") doc.isStarred = false;
    else applyFolderAction(doc, action);
    await doc.save();
  }

  res.json({ success: true, updatedCount: docs.length });
});

const deleteMail = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid mail ID." });
  }
  const mail = await MailMessage.findOne({
    _id: req.params.id,
    organization: req.tenantId,
    owner: req.user._id,
  });
  if (!mail) return res.status(404).json({ success: false, message: "Message not found." });

  if (mail.folder === "trash" || mail.folder === "drafts" || req.query.permanent === "true") {
    const paths = (mail.attachments || []).map((a) => a.storagePath);
    await MailMessage.deleteOne({ _id: mail._id, organization: req.tenantId, owner: req.user._id });
    await cleanupUnreferencedFiles(paths);
    return res.json({ success: true, permanent: true });
  }

  applyFolderAction(mail, "trash");
  await mail.save();
  res.json({ success: true, permanent: false, data: serializeMail(mail) });
});

const downloadAttachment = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.attachmentId)) {
    return res.status(400).json({ success: false, message: "Invalid attachment request." });
  }
  const mail = await MailMessage.findOne({
    _id: req.params.id,
    organization: req.tenantId,
    owner: req.user._id,
  });
  if (!mail) return res.status(404).json({ success: false, message: "Message not found." });

  const att = (mail.attachments || []).find((item) => String(item._id) === String(req.params.attachmentId));
  if (!att) return res.status(404).json({ success: false, message: "Attachment not found." });

  const resolved = path.resolve(att.storagePath || "");
  if (!resolved.startsWith(MAIL_UPLOAD_DIR) || !fs.existsSync(resolved)) {
    return res.status(404).json({ success: false, message: "Attachment file is unavailable." });
  }

  res.setHeader("X-Content-Type-Options", "nosniff");
  res.download(resolved, att.originalName || "attachment");
});

const multer = require("multer");
const mailAttachmentUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureMailUploadDir();
      cb(null, MAIL_UPLOAD_DIR);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || "").toLowerCase().replace(/[^a-z0-9.]/g, "");
      cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
    },
  }),
  fileFilter: (_req, file, cb) => {
    const allowedExt = /\.(pdf|doc|docx|xls|xlsx|txt|csv|png|jpg|jpeg|gif)$/i;
    const allowedMime = /^(application\/(pdf|msword|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet)|vnd\.ms-excel)|text\/(plain|csv)|image\/(png|jpeg|gif))$/i;
    if (allowedExt.test(file.originalname || "") && allowedMime.test(file.mimetype || "")) {
      return cb(null, true);
    }
    return cb(Object.assign(new Error("Unsupported attachment file type."), { statusCode: 400 }));
  },
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_ATTACHMENTS },
});

module.exports = {
  getMailCounts,
  getSuggestions,
  listMails,
  getMailById,
  saveDraft,
  sendMail,
  retryMail,
  updateMail,
  bulkUpdateMails,
  deleteMail,
  downloadAttachment,
  mailAttachmentUpload,
  processDueScheduledMails,
  sanitizeMailHtml,
};
