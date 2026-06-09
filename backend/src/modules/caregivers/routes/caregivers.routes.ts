import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  getMeCaregiverController,
  getCaregiverController,
  listCaregiversController,
  updateCaregiverController,
  deleteCaregiverController,
} from "../controller/caregivers.controller.js";

const router = Router();

router.get("/me", authenticate, getMeCaregiverController);
router.get("/", authenticate, requireRole("hew", "admin"), listCaregiversController);
router.get("/:profileId", authenticate, requireRole("hew", "admin"), getCaregiverController);
router.put("/:profileId", authenticate, requireRole("hew", "admin"), updateCaregiverController);
router.delete("/:profileId", authenticate, requireRole("admin"), deleteCaregiverController);

export default router;
