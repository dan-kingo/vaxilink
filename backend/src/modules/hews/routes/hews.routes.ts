import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  getHewController,
  listHewsController,
  updateHewController,
  deleteHewController,
  listKebeleAssignmentsController,
  listCaregiverAssignmentsController,
} from "../controller/hews.controller.js";

const router = Router();

router.get("/", authenticate, requireRole("admin"), listHewsController);
router.get("/:profileId", authenticate, requireRole("hew", "admin"), getHewController);
router.put("/:profileId", authenticate, requireRole("hew", "admin"), updateHewController);
router.delete("/:profileId", authenticate, requireRole("admin"), deleteHewController);

router.get("/:profileId/kebele-assignments", authenticate, requireRole("hew", "admin"), listKebeleAssignmentsController);

router.get("/:profileId/caregiver-assignments", authenticate, requireRole("hew", "admin"), listCaregiverAssignmentsController);

export default router;
