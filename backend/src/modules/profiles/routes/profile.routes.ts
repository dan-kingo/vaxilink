import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import { uploadAvatar } from "../../../middlewares/upload.js";
import {
  getMeController,
  updateMeController,
  updateMeCaregiverController,
  updateMeHewController,
  createMyHouseholdController,
  getProfileController,
  listProfilesController,
  adminUpdateProfileController,
  deactivateProfileController,
  uploadAvatarController,
  getMyActivityLogController,
  getMyKebeleAssignmentsController,
  getMyCaregiverAssignmentsController,
} from "../controller/profile.controller.js";

const profileRouter = Router();

profileRouter.get("/me", authenticate, getMeController);
profileRouter.put("/me", authenticate, updateMeController);

profileRouter.put("/me/caregiver", authenticate, updateMeCaregiverController);
profileRouter.put("/me/hew", authenticate, updateMeHewController);
profileRouter.post("/me/household", authenticate, createMyHouseholdController);

profileRouter.get("/me/activity-log", authenticate, getMyActivityLogController);
profileRouter.get("/me/kebele-assignments", authenticate, getMyKebeleAssignmentsController);
profileRouter.get("/me/caregiver-assignments", authenticate, getMyCaregiverAssignmentsController);

profileRouter.post("/avatar", authenticate, uploadAvatar, uploadAvatarController);

profileRouter.get("/", authenticate, requireRole("admin"), listProfilesController);
profileRouter.get("/:id", authenticate, requireRole("admin"), getProfileController);
profileRouter.patch("/:id", authenticate, requireRole("admin"), adminUpdateProfileController);
profileRouter.delete("/:id", authenticate, requireRole("admin"), deactivateProfileController);

export default profileRouter;
