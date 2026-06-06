import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  overviewController,
  coverageController,
  zeroDoseController,
  defaulterController,
  areaTreeController,
  heatmapController,
} from "../controller/analytics.controller.js";

const router = Router();

router.get("/overview", authenticate, overviewController);
router.get("/coverage", authenticate, coverageController);
router.get("/zero-dose", authenticate, zeroDoseController);
router.get("/defaulters", authenticate, defaulterController);
router.get("/area-tree", authenticate, areaTreeController);
router.get("/heatmap", authenticate, heatmapController);

export default router;
