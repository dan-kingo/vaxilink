import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  areaTreeController,
  coverageController,
  coverageTrendController,
  defaulterController,
  heatmapController,
  overviewController,
  recentActivityController,
  zeroDoseController,
} from "../controller/analytics.controller.js";

const router = Router();

router.get("/overview", authenticate, overviewController);
router.get("/coverage", authenticate, coverageController);
router.get("/zero-dose", authenticate, zeroDoseController);
router.get("/defaulters", authenticate, defaulterController);
router.get("/area-tree", authenticate, areaTreeController);
router.get("/heatmap", authenticate, heatmapController);
router.get("/coverage-trend", authenticate, coverageTrendController);
router.get("/recent-activity", authenticate, recentActivityController);

export default router;
