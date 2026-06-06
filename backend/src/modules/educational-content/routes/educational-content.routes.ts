import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createContentController,
  getContentController,
  listContentController,
  updateContentController,
  deleteContentController,
  publishContentController,
  unpublishContentController,
} from "../controller/educational-content.controller.js";

const router = Router();

router.get("/", authenticate, listContentController);
router.get("/:id", authenticate, getContentController);

router.post("/", authenticate, requireRole("admin"), createContentController);
router.put("/:id", authenticate, requireRole("admin"), updateContentController);
router.delete("/:id", authenticate, requireRole("admin"), deleteContentController);
router.put("/:id/publish", authenticate, requireRole("admin"), publishContentController);
router.put("/:id/unpublish", authenticate, requireRole("admin"), unpublishContentController);

export default router;
