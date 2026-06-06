import { Router } from "express";
import { authenticate } from "../../../middlewares/auth.js";
import {
  registerPushTokenController,
  unregisterPushTokenController,
  listNotificationsController,
  markReadController,
  markAllReadController,
  unreadCountController,
} from "../controllers/notifications.controller.js";

const router = Router();

router.get("/", authenticate, listNotificationsController);
router.get("/unread-count", authenticate, unreadCountController);
router.put("/:id/read", authenticate, markReadController);
router.put("/read-all", authenticate, markAllReadController);
router.post("/push-token", authenticate, registerPushTokenController);
router.delete("/push-token", authenticate, unregisterPushTokenController);

export default router;
