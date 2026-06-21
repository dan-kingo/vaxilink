import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createHomeVisitController,
  getHomeVisitController,
  listHomeVisitsController,
  updateHomeVisitController,
  deleteHomeVisitController,
  completeHomeVisitController,
} from "../controller/home-visits.controller.js";

const router = Router();

router.get("/", authenticate, requireRole("hew", "admin"), listHomeVisitsController);
router.get("/:id", authenticate, requireRole("hew", "admin"), getHomeVisitController);

router.post("/", authenticate, requireRole("hew", "admin"), createHomeVisitController);
router.put("/:id", authenticate, requireRole("hew", "admin"), updateHomeVisitController);
router.put("/:id/complete", authenticate, requireRole("hew", "admin"), completeHomeVisitController);
router.delete("/:id", authenticate, requireRole("admin"), deleteHomeVisitController);

export default router;
