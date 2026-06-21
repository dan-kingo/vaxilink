import { Router } from "express";
import { authenticate, requireRole } from "../../../middlewares/auth.js";
import {
  createReminderController,
  getReminderController,
  listRemindersController,
  listMyRemindersController,
  updateReminderController,
  deleteReminderController,
} from "../controller/reminders.controller.js";

const router = Router();

// Caregivers use /my (scoped to their own children). The unscoped list and
// detail-by-id are restricted to admin/hew to prevent enumerating other
// children's reminders.
router.get("/my", authenticate, listMyRemindersController);
router.get("/", authenticate, requireRole("admin", "hew"), listRemindersController);
router.get("/:id", authenticate, requireRole("admin", "hew"), getReminderController);

router.post("/", authenticate, requireRole("admin", "hew"), createReminderController);
router.put("/:id", authenticate, requireRole("admin", "hew"), updateReminderController);
router.delete("/:id", authenticate, requireRole("admin"), deleteReminderController);

export default router;
