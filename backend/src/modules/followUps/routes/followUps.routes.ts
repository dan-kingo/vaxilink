import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createFollowUpController,
  getFollowUpController,
  listFollowUpsController,
  updateFollowUpController,
  deleteFollowUpController,
} from "../controller/followUps.controller.js";

const router = Router();

router.get("/", authenticate, requireRole("admin", "hew"), listFollowUpsController);
router.get("/:id", authenticate, requireRole("admin", "hew"), getFollowUpController);

router.post("/", authenticate, requireRole("admin", "hew"), createFollowUpController);
router.put("/:id", authenticate, requireRole("admin", "hew"), updateFollowUpController);
router.delete("/:id", authenticate, requireRole("admin"), deleteFollowUpController);

export default router;
