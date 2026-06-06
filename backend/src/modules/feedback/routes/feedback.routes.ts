import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  submitFeedbackController,
  getFeedbackController,
  listFeedbackController,
  resolveFeedbackController,
  deleteFeedbackController,
} from "../controller/feedback.controller.js";

const router = Router();

router.get("/", authenticate, listFeedbackController);
router.get("/:id", authenticate, getFeedbackController);

router.post("/", authenticate, submitFeedbackController);
router.put("/:id/resolve", authenticate, requireRole("admin"), resolveFeedbackController);
router.delete("/:id", authenticate, requireRole("admin"), deleteFeedbackController);

export default router;
