import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import { uploadFeedbackAttachment } from "../../../middlewares/upload.js";
import {
  submitFeedbackController,
  getFeedbackController,
  listFeedbackController,
  feedbackStatsController,
  updateMyFeedbackController,
  resolveFeedbackController,
  changeStatusController,
  updateNotesController,
  escalateFeedbackController,
  addMessageController,
  uploadAttachmentController,
  deleteFeedbackController,
} from "../controller/feedback.controller.js";

const router = Router();

router.get("/", authenticate, listFeedbackController);
router.get("/stats", authenticate, requireRole("admin"), feedbackStatsController);
router.get("/:id", authenticate, getFeedbackController);

router.post("/", authenticate, submitFeedbackController);
router.put("/:id", authenticate, updateMyFeedbackController);

// Admin moderation workflow.
router.put("/:id/resolve", authenticate, requireRole("admin"), resolveFeedbackController);
router.put("/:id/status", authenticate, requireRole("admin"), changeStatusController);
router.put("/:id/notes", authenticate, requireRole("admin"), updateNotesController);
router.post("/:id/escalate", authenticate, requireRole("admin"), escalateFeedbackController);
router.post("/:id/messages", authenticate, requireRole("admin"), addMessageController);
router.post(
  "/:id/attachments",
  authenticate,
  uploadFeedbackAttachment,
  uploadAttachmentController,
);

router.delete("/:id", authenticate, deleteFeedbackController);

export default router;
