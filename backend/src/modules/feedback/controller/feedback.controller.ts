import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  submitFeedback,
  getFeedbackById,
  listFeedback,
  resolveFeedback,
  deleteFeedback,
} from "../services/feedback.service.js";
import {
  createFeedbackSchema,
  resolveFeedbackSchema,
  listFeedbackQuerySchema,
} from "../schema/feedback.schema.js";

export async function submitFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createFeedbackSchema.parse(req.body);
    const feedback = await submitFeedback(input, req.user!.id);
    return sendSuccess(res, feedback, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const feedback = await getFeedbackById(id);
    return sendSuccess(res, feedback);
  } catch (err) {
    return next(err);
  }
}

export async function listFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listFeedbackQuerySchema.parse(req.query);
    const result = await listFeedback(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function resolveFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = resolveFeedbackSchema.parse(req.body);
    const feedback = await resolveFeedback(id, input, req.user!.id);
    return sendSuccess(res, feedback);
  } catch (err) {
    return next(err);
  }
}

export async function deleteFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteFeedback(id);
    return sendSuccess(res, { message: "Feedback deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
