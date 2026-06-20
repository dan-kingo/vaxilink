import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  uploadEducationalMedia,
  uploadContentAttachment,
  uploadContentThumbnail,
} from "../../../middlewares/upload.js";
import {
  createContentController,
  getContentController,
  listContentController,
  contentStatsController,
  updateContentController,
  transitionWorkflowController,
  incrementViewsController,
  deleteContentController,
  publishContentController,
  unpublishContentController,
  uploadContentMediaController,
  uploadThumbnailController,
  addAttachmentController,
  deleteAttachmentController,
} from "../controller/educational-content.controller.js";

const router = Router();

router.get("/", authenticate, listContentController);
router.get("/stats", authenticate, requireRole("admin"), contentStatsController);
router.get("/:id", authenticate, getContentController);

// View tracking — any authenticated reader can register a view.
router.post("/:id/view", authenticate, incrementViewsController);

router.post("/", authenticate, requireRole("admin"), createContentController);
router.put("/:id", authenticate, requireRole("admin"), updateContentController);
router.delete("/:id", authenticate, requireRole("admin"), deleteContentController);

router.put("/:id/publish", authenticate, requireRole("admin"), publishContentController);
router.put("/:id/unpublish", authenticate, requireRole("admin"), unpublishContentController);
router.put("/:id/workflow", authenticate, requireRole("admin"), transitionWorkflowController);

router.post(
  "/:id/media",
  authenticate,
  requireRole("admin"),
  uploadEducationalMedia,
  uploadContentMediaController,
);
router.post(
  "/:id/thumbnail",
  authenticate,
  requireRole("admin"),
  uploadContentThumbnail,
  uploadThumbnailController,
);
router.post(
  "/:id/attachments",
  authenticate,
  requireRole("admin"),
  uploadContentAttachment,
  addAttachmentController,
);
router.delete(
  "/:id/attachments/:attachmentId",
  authenticate,
  requireRole("admin"),
  deleteAttachmentController,
);

export default router;
