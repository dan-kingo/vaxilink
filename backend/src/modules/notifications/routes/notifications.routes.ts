import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  registerPushTokenController,
  unregisterPushTokenController,
  listNotificationsController,
  notificationStatsController,
  markReadController,
  markAllReadController,
  resolveController,
  deleteController,
  unreadCountController,
} from "../controllers/notifications.controller.js";

const router = Router();

router.get("/", authenticate, listNotificationsController);
router.get("/stats", authenticate, notificationStatsController);
router.get("/unread-count", authenticate, unreadCountController);

router.put("/read-all", authenticate, markAllReadController);

// Push token routes are registered before the dynamic `/:id` routes so the
// literal path is not swallowed by the `:id` parameter.
router.post("/push-token", authenticate, registerPushTokenController);
router.delete("/push-token", authenticate, unregisterPushTokenController);

router.put("/:id/read", authenticate, markReadController);
router.put("/:id/resolve", authenticate, resolveController);
router.delete("/:id", authenticate, deleteController);

export default router;
