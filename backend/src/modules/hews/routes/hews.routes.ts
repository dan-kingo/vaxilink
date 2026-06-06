import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  getHewController,
  listHewsController,
  updateHewController,
  deleteHewController,
  createKebeleAssignmentController,
  listKebeleAssignmentsController,
  updateKebeleAssignmentController,
  listCaregiverAssignmentsController,
} from "../controller/hews.controller.js";

const router = Router();

router.get("/", authenticate, listHewsController);
router.get("/:profileId", authenticate, getHewController);
router.put("/:profileId", authenticate, updateHewController);
router.delete("/:profileId", authenticate, deleteHewController);

router.get("/:profileId/kebele-assignments", authenticate, listKebeleAssignmentsController);
router.post("/:profileId/kebele-assignments", authenticate, createKebeleAssignmentController);
router.patch("/kebele-assignments/:id", authenticate, updateKebeleAssignmentController);

router.get("/:profileId/caregiver-assignments", authenticate, listCaregiverAssignmentsController);

export default router;
