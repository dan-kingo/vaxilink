import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createReminder,
  getReminderById,
  listReminders,
  updateReminder,
  deleteReminder,
  listMyReminders,
} from "../services/reminders.service.js";
import {
  createReminderSchema,
  updateReminderSchema,
  listRemindersQuerySchema,
} from "../schema/reminders.schema.js";

export async function createReminderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createReminderSchema.parse(req.body);
    const reminder = await createReminder(input);
    return sendSuccess(res, reminder, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getReminderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const reminder = await getReminderById(id);
    return sendSuccess(res, reminder);
  } catch (err) {
    return next(err);
  }
}

export async function listMyRemindersController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.user!.id;
    const reminders = await listMyReminders(profileId);
    return sendSuccess(res, reminders);
  } catch (err) {
    return next(err);
  }
}

export async function listRemindersController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listRemindersQuerySchema.parse(req.query);
    const result = await listReminders(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateReminderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateReminderSchema.parse(req.body);
    const reminder = await updateReminder(id, input);
    return sendSuccess(res, reminder);
  } catch (err) {
    return next(err);
  }
}

export async function deleteReminderController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteReminder(id);
    return sendSuccess(res, { message: "Reminder deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
