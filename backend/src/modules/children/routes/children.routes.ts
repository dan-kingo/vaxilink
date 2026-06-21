import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import { uploadPhoto } from "../../../middlewares/upload.js";
import {
  createChildController,
  getChildController,
  listChildrenController,
  listMyChildrenController,
  updateChildController,
  deleteChildController,
  uploadChildPhotoController,
} from "../controller/children.controller.js";

const router = Router();

router.get("/", authenticate, listChildrenController);
router.get("/me", authenticate, listMyChildrenController);
router.get("/:id", authenticate, getChildController);
router.post("/", authenticate, requireRole("caregiver", "hew", "admin"), createChildController);
router.put("/:id", authenticate, requireRole("caregiver", "hew", "admin"), updateChildController);
router.delete("/:id", authenticate, requireRole("admin"), deleteChildController);
router.post(
  "/:id/photo",
  authenticate,
  requireRole("caregiver", "hew", "admin"),
  uploadPhoto,
  uploadChildPhotoController,
);

export default router;
