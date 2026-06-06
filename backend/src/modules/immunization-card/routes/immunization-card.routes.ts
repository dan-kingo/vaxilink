import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  getImmunizationCardController,
  downloadImmunizationCardController,
} from "../controller/immunization-card.controller.js";

const router = Router();

router.get("/:childId", authenticate, getImmunizationCardController);
router.get("/:childId/download", authenticate, downloadImmunizationCardController);

export default router;
