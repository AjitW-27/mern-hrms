const express = require("express");
const router = express.Router();
const { protect, permit } = require("../middleware/authMiddleware");
const controller = require("../controllers/communicationController");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const chatUploadDir = path.resolve(__dirname, "..", "uploads", "chat");
fs.mkdirSync(chatUploadDir, { recursive: true });
const chatUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, chatUploadDir),
    filename: (_req, file, cb) => cb(null, `${crypto.randomBytes(18).toString("hex")}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "application/pdf", "text/plain"]);
    cb(null, allowed.has(file.mimetype));
  },
});

router.use(protect);

router.get("/contacts", permit("communication", "read"), controller.listContacts);
router.get("/unread-summary", permit("communication", "read"), controller.unreadSummary);
router.get("/conversations", permit("communication", "read"), controller.listConversations);
router.post("/conversations", permit("communication", "create"), controller.createConversation);
router.get("/conversations/:id/messages", permit("communication", "read"), controller.listMessages);
router.put("/conversations/:id/read", permit("communication", "update"), controller.markConversationRead);
router.post("/conversations/:id/messages", permit("communication", "create"), chatUpload.single("attachment"), controller.createMessage);
router.patch("/conversations/:conversationId/messages/:messageId", permit("communication", "update"), controller.updateMessage);
router.delete("/conversations/:conversationId/messages/:messageId", permit("communication", "delete"), controller.deleteMessage);
router.post("/conversations/:conversationId/messages/:messageId/reactions", permit("communication", "update"), controller.toggleMessageReaction);
router.get("/conversations/:conversationId/messages/:messageId/attachments/:attachmentId", permit("communication", "read"), controller.downloadMessageAttachment);
router.get("/meetings", permit("communication", "read"), controller.listMeetings);
router.post("/meetings", permit("communication", "create"), controller.createMeeting);
router.patch("/meetings/:id/cancel", permit("communication", "update"), controller.cancelMeeting);
router.get("/calls", permit("communication", "read"), controller.listCalls);
router.post("/calls", permit("communication", "create"), controller.createCall);
router.patch("/calls/:id/status", permit("communication", "update"), controller.updateCallStatus);

module.exports = router;
