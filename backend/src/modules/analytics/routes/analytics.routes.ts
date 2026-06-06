import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  overviewController,
  coverageController,
  zeroDoseController,
  defaulterController,
  areaTreeController,
} from "../controller/analytics.controller.js";

const router = Router();

router.get("/overview", authenticate, overviewController);
router.get("/coverage", authenticate, coverageController);
router.get("/zero-dose", authenticate, zeroDoseController);
router.get("/defaulters", authenticate, defaulterController);
router.get("/area-tree", authenticate, areaTreeController);

export default router;
