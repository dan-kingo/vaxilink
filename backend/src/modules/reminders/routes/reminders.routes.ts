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

router.get("/my", authenticate, listMyRemindersController);
router.get("/", authenticate, listRemindersController);
router.get("/:id", authenticate, getReminderController);

router.post("/", authenticate, requireRole("admin", "hew"), createReminderController);
router.put("/:id", authenticate, requireRole("admin", "hew"), updateReminderController);
router.delete("/:id", authenticate, requireRole("admin"), deleteReminderController);

export default router;
