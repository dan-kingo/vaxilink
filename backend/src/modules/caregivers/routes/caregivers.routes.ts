import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  createCaregiverController,
  getCaregiverController,
  listCaregiversController,
  updateCaregiverController,
  deleteCaregiverController,
} from "../controller/caregivers.controller.js";

const router = Router();

router.post("/", authenticate, createCaregiverController);
router.get("/", authenticate, listCaregiversController);
router.get("/:profileId", authenticate, getCaregiverController);
router.put("/:profileId", authenticate, updateCaregiverController);
router.delete("/:profileId", authenticate, deleteCaregiverController);

export default router;
