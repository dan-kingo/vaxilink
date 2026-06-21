import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  getHewController,
  listHewsController,
  updateHewController,
  deleteHewController,
  listKebeleAssignmentsController,
  listCaregiverAssignmentsController,
  createKebeleAssignmentController,
  endKebeleAssignmentController,
  createCaregiverAssignmentController,
  removeCaregiverAssignmentController,
} from "../controller/hews.controller.js";

const router = Router();

router.get("/", authenticate, requireRole("admin"), listHewsController);
router.get("/:profileId", authenticate, requireRole("hew", "admin"), getHewController);
router.put("/:profileId", authenticate, requireRole("hew", "admin"), updateHewController);
router.delete("/:profileId", authenticate, requireRole("admin"), deleteHewController);

// Kebele assignments: read for hew/admin; create/end-date are admin-only.
router.get("/:profileId/kebele-assignments", authenticate, requireRole("hew", "admin"), listKebeleAssignmentsController);
router.post("/:profileId/kebele-assignments", authenticate, requireRole("admin"), createKebeleAssignmentController);
router.delete("/:profileId/kebele-assignments/:assignmentId", authenticate, requireRole("admin"), endKebeleAssignmentController);

// Caregiver assignments: read for hew/admin; create/remove are admin-only.
router.get("/:profileId/caregiver-assignments", authenticate, requireRole("hew", "admin"), listCaregiverAssignmentsController);
router.post("/:profileId/caregiver-assignments", authenticate, requireRole("admin"), createCaregiverAssignmentController);
router.delete("/:profileId/caregiver-assignments/:assignmentId", authenticate, requireRole("admin"), removeCaregiverAssignmentController);

export default router;
