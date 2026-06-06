import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createScheduleRuleController,
  getScheduleRuleController,
  listScheduleRulesController,
  updateScheduleRuleController,
  deleteScheduleRuleController,
  computeScheduleController,
} from "../controller/schedules.controller.js";

const router = Router();

router.get("/compute", authenticate, computeScheduleController);
router.get("/", authenticate, listScheduleRulesController);
router.get("/:id", authenticate, getScheduleRuleController);

router.post("/", authenticate, requireRole("admin"), createScheduleRuleController);
router.put("/:id", authenticate, requireRole("admin"), updateScheduleRuleController);
router.delete("/:id", authenticate, requireRole("admin"), deleteScheduleRuleController);

export default router;
