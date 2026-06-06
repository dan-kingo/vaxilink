import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createFollowUp,
  getFollowUpById,
  listFollowUps,
  updateFollowUp,
  deleteFollowUp,
} from "../services/followUps.service.js";
import {
  createFollowUpSchema,
  updateFollowUpSchema,
  listFollowUpsQuerySchema,
} from "../schema/followUps.schema.js";

export async function createFollowUpController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createFollowUpSchema.parse(req.body);
    const profileId = req.user?.id;
    const followUp = await createFollowUp(input, profileId);
    return sendSuccess(res, followUp, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getFollowUpController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const followUp = await getFollowUpById(id);
    return sendSuccess(res, followUp);
  } catch (err) {
    return next(err);
  }
}

export async function listFollowUpsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listFollowUpsQuerySchema.parse(req.query);
    const result = await listFollowUps(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateFollowUpController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateFollowUpSchema.parse(req.body);
    const followUp = await updateFollowUp(id, input);
    return sendSuccess(res, followUp);
  } catch (err) {
    return next(err);
  }
}

export async function deleteFollowUpController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteFollowUp(id);
    return sendSuccess(res, { message: "Follow-up deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
