import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import { uploadAvatar } from "../../../middlewares/upload.js";
import {
  getMeController,
  updateMeController,
  getProfileController,
  listProfilesController,
  adminUpdateProfileController,
  deactivateProfileController,
  uploadAvatarController,
} from "../controller/profile.controller.js";

const profileRouter = Router();

profileRouter.get("/me", authenticate, getMeController);
profileRouter.put("/me", authenticate, updateMeController);

profileRouter.post("/avatar", authenticate, uploadAvatar, uploadAvatarController);

profileRouter.get("/", authenticate, listProfilesController);
profileRouter.get("/:id", authenticate, getProfileController);
profileRouter.patch("/:id", authenticate, adminUpdateProfileController);
profileRouter.delete("/:id", authenticate, deactivateProfileController);

export default profileRouter;
