import type { Request, Response, NextFunction } from "express";
import { sendError, sendSuccess } from "../../../utils/response.js";
import {
  getCaregiverProfileById,
  listCaregiverProfiles,
  updateCaregiverProfile,
  deleteCaregiverProfile,
} from "../services/caregivers.service.js";
import {
  updateCaregiverSchema,
  listCaregiversQuerySchema,
} from "../schema/caregivers.schema.js";

export async function getMeCaregiverController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.user!.role !== "caregiver") {
      return sendError(res, "Only caregivers can view caregiver profile", 403);
    }
    const profile = await getCaregiverProfileById(req.user!.id);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function getCaregiverController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.params.profileId as string;
    const profile = await getCaregiverProfileById(profileId);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function listCaregiversController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listCaregiversQuerySchema.parse(req.query);
    const result = await listCaregiverProfiles(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateCaregiverController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.params.profileId as string;
    const input = updateCaregiverSchema.parse(req.body);
    const profile = await updateCaregiverProfile(profileId, input);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function deleteCaregiverController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.params.profileId as string;
    await deleteCaregiverProfile(profileId);
    return sendSuccess(res, { message: "Caregiver profile deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
