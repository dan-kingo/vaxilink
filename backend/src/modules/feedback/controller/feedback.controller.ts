import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import ApiError from "../../../errors/ApiError.js";
import { uploadFeedbackAttachment } from "../../../services/storage.js";
import {
  submitFeedback,
  getFeedbackById,
  listFeedback,
  getFeedbackStats,
  resolveFeedback,
  changeFeedbackStatus,
  updateResolutionNotes,
  escalateFeedback,
  addFeedbackMessage,
  addFeedbackAttachment,
  updateMyFeedback,
  deleteFeedback,
} from "../services/feedback.service.js";
import {
  createFeedbackSchema,
  updateMyFeedbackSchema,
  resolveFeedbackSchema,
  changeStatusSchema,
  resolutionNotesSchema,
  escalateSchema,
  addMessageSchema,
  listFeedbackQuerySchema,
  feedbackStatsQuerySchema,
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

export async function updateMyFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateMyFeedbackSchema.parse(req.body) as {
      category?: string;
      subject?: string;
      message?: string;
    };
    const feedback = await updateMyFeedback(id, req.user!.id, input);
    return sendSuccess(res, feedback);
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

export async function feedbackStatsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = feedbackStatsQuerySchema.parse(req.query);
    const stats = await getFeedbackStats(params);
    return sendSuccess(res, stats);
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

export async function changeStatusController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const { status, note } = changeStatusSchema.parse(req.body);
    const feedback = await changeFeedbackStatus(id, status, note, req.user!.id);
    return sendSuccess(res, feedback);
  } catch (err) {
    return next(err);
  }
}

export async function updateNotesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const { resolution_notes } = resolutionNotesSchema.parse(req.body);
    const feedback = await updateResolutionNotes(id, resolution_notes);
    return sendSuccess(res, feedback);
  } catch (err) {
    return next(err);
  }
}

export async function escalateFeedbackController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const { note } = escalateSchema.parse(req.body);
    const feedback = await escalateFeedback(id, note, req.user!.id);
    return sendSuccess(res, feedback);
  } catch (err) {
    return next(err);
  }
}

export async function addMessageController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const { body } = addMessageSchema.parse(req.body);
    const message = await addFeedbackMessage(id, body, req.user!.id);
    return sendSuccess(res, message, 201);
  } catch (err) {
    return next(err);
  }
}

export async function uploadAttachmentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const file = req.file;
    if (!file) throw new ApiError("No file provided", 400);

    // Only the feedback submitter or an admin may attach files.
    if (req.user!.role !== "admin") {
      const feedback = await getFeedbackById(id);
      if (feedback.submitted_by_profile_id !== req.user!.id) {
        throw new ApiError("You can only attach files to your own feedback", 403);
      }
    }

    const url = await uploadFeedbackAttachment(
      id,
      file.originalname,
      file.buffer,
      file.mimetype,
    );
    const attachment = await addFeedbackAttachment(
      id,
      {
        file_name: file.originalname,
        file_url: url,
        file_size: file.size,
        content_type: file.mimetype,
      },
      req.user!.id,
    );
    return sendSuccess(res, attachment, 201);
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
    const isAdmin = req.user!.role === "admin";
    await deleteFeedback(id, req.user!.id, isAdmin);
    return sendSuccess(res, { message: "Feedback deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
