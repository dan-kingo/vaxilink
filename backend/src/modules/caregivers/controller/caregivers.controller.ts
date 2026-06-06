import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createCaregiverProfile,
  getCaregiverProfileById,
  listCaregiverProfiles,
  updateCaregiverProfile,
  deleteCaregiverProfile,
} from "../services/caregivers.service.js";
import {
  createCaregiverSchema,
  updateCaregiverSchema,
  listCaregiversQuerySchema,
} from "../schema/caregivers.schema.js";

export async function createCaregiverController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createCaregiverSchema.parse(req.body);
    const profile = await createCaregiverProfile(input);
    return sendSuccess(res, profile, 201);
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
