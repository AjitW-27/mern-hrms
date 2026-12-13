const express = require("express");
const rateLimit = require("express-rate-limit");
const { protect, permit } = require("../middleware/authMiddleware");
const { requireTenant } = require("../middleware/tenantContext");
const controller = require("../controllers/mailController");

const router = express.Router();

const mailSendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.MAIL_RATE_LIMIT_MAX || 25),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many email send requests. Please try again shortly." },
});

router.use(protect, requireTenant);

router.get("/counts", permit("communication", "read"), controller.getMailCounts);
router.get("/suggestions", permit("communication", "read"), controller.getSuggestions);
router.get("/", permit("communication", "read"), controller.listMails);
router.get("/:id", permit("communication", "read"), controller.getMailById);
router.get("/:id/attachments/:attachmentId", permit("communication", "read"), controller.downloadAttachment);

router.post(
  "/drafts",
  permit("communication", "create"),
  controller.mailAttachmentUpload.array("attachments", 5),
  controller.saveDraft
);

router.post(
  "/send",
  mailSendLimiter,
  permit("communication", "create"),
  controller.mailAttachmentUpload.array("attachments", 5),
  controller.sendMail
);

router.post("/:id/retry", mailSendLimiter, permit("communication", "create"), controller.retryMail);
router.post("/bulk", permit("communication", "update"), controller.bulkUpdateMails);
router.patch("/:id", permit("communication", "update"), controller.updateMail);
router.delete("/:id", permit("communication", "update"), controller.deleteMail);

module.exports = router;
