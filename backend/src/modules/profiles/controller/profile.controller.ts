import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  getProfileById,
  updateOwnProfile,
  adminUpdateProfile,
  listProfiles,
  deactivateProfile,
} from "../services/profile.service.js";
import {
  updateProfileSchema,
  adminUpdateProfileSchema,
  listProfilesQuerySchema,
} from "../schema/profile.schema.js";

export async function getMeController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profile = await getProfileById(req.user!.id);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function updateMeController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = updateProfileSchema.parse(req.body);
    const profile = await updateOwnProfile(req.user!.id, input);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function getProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const profile = await getProfileById(id);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function listProfilesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listProfilesQuerySchema.parse(req.query);
    const result = await listProfiles(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function adminUpdateProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = adminUpdateProfileSchema.parse(req.body);
    const profile = await adminUpdateProfile(id, input);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function deactivateProfileController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deactivateProfile(id);
    return sendSuccess(res, { message: "Profile deactivated successfully" });
  } catch (err) {
    return next(err);
  }
}
