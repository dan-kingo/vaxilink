import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  getCaregiverController,
  listCaregiversController,
  updateCaregiverController,
  deleteCaregiverController,
} from "../controller/caregivers.controller.js";

const router = Router();

router.get("/", authenticate, listCaregiversController);
router.get("/:profileId", authenticate, getCaregiverController);
router.put("/:profileId", authenticate, updateCaregiverController);
router.delete("/:profileId", authenticate, deleteCaregiverController);

export default router;
