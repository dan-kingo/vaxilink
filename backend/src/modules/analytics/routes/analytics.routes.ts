import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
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

// Analytics expose population-wide data including caregiver PII (defaulter
// lists, zero-dose). Restricted to admin + hew. Caregivers have no access.
// HEW responses are area-scoped to their assigned kebeles at the controller
// layer (injects kebele_ids into the service functions).
const analyticsAccess = [authenticate, requireRole("admin", "hew")] as const;

router.get("/overview", ...analyticsAccess, overviewController);
router.get("/coverage", ...analyticsAccess, coverageController);
router.get("/zero-dose", ...analyticsAccess, zeroDoseController);
router.get("/defaulters", ...analyticsAccess, defaulterController);
router.get("/area-tree", ...analyticsAccess, areaTreeController);
router.get("/heatmap", ...analyticsAccess, heatmapController);
router.get("/coverage-trend", ...analyticsAccess, coverageTrendController);
router.get("/recent-activity", ...analyticsAccess, recentActivityController);

export default router;
