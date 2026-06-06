import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  registerPushToken,
  unregisterPushToken,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getUnreadCount,
} from "../../../services/notifications/index.js";
import {
  registerPushTokenSchema,
  unregisterPushTokenSchema,
  listNotificationsQuerySchema,
} from "../schemas/notifications.schema.js";

export async function registerPushTokenController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    const input = registerPushTokenSchema.parse(req.body);
    await registerPushToken(profileId, input.token, input.platform);
    return sendSuccess(res, { message: "Push token registered" });
  } catch (err) {
    return next(err);
  }
}

export async function unregisterPushTokenController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    const input = unregisterPushTokenSchema.parse(req.body);
    await unregisterPushToken(profileId, input.token);
    return sendSuccess(res, { message: "Push token unregistered" });
  } catch (err) {
    return next(err);
  }
}

export async function listNotificationsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    const params = listNotificationsQuerySchema.parse(req.query);
    const result = await getNotifications(profileId, params.page, params.limit);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function markReadController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    const id = req.params.id as string;
    await markNotificationRead(id, profileId);
    return sendSuccess(res, { message: "Notification marked as read" });
  } catch (err) {
    return next(err);
  }
}

export async function markAllReadController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    await markAllNotificationsRead(profileId);
    return sendSuccess(res, { message: "All notifications marked as read" });
  } catch (err) {
    return next(err);
  }
}

export async function unreadCountController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    const count = await getUnreadCount(profileId);
    return sendSuccess(res, { unread_count: count });
  } catch (err) {
    return next(err);
  }
}
