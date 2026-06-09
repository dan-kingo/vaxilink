import type { Request, Response, NextFunction } from "express";
import { sendSuccess, sendError } from "../../../utils/response.js";
import {
  getProfileById,
  updateOwnProfile,
  updateOwnCaregiverProfile,
  updateOwnHewProfile,
  createMyHousehold,
  adminUpdateProfile,
  listProfiles,
  deactivateProfile,
  uploadProfileAvatar,
  getMyActivityLog,
  getMyKebeleAssignments,
  getMyCaregiverAssignments,
} from "../services/profile.service.js";
import {
  updateProfileSchema,
  updateMeCaregiverSchema,
  updateMeHewSchema,
  createMyHouseholdSchema,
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

export async function updateMeCaregiverController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.user!.role !== "caregiver") {
      return sendError(res, "Only caregivers can update caregiver profile", 403);
    }
    const input = updateMeCaregiverSchema.parse(req.body);
    const profile = await updateOwnCaregiverProfile(req.user!.id, input);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function updateMeHewController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.user!.role !== "hew") {
      return sendError(res, "Only HEWs can update HEW profile", 403);
    }
    const input = updateMeHewSchema.parse(req.body);
    const profile = await updateOwnHewProfile(req.user!.id, input);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function createMyHouseholdController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.user!.role !== "caregiver") {
      return sendError(res, "Only caregivers can create a household", 403);
    }
    const input = createMyHouseholdSchema.parse(req.body);
    const household = await createMyHousehold(req.user!.id, req.user!, input);
    return sendSuccess(res, household, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getMyActivityLogController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 10));
    const result = await getMyActivityLog(req.user!.id, page, limit);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function getMyKebeleAssignmentsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.user!.role !== "hew") {
      return sendError(res, "Only HEWs can view kebele assignments", 403);
    }
    const assignments = await getMyKebeleAssignments(req.user!.id);
    return sendSuccess(res, assignments);
  } catch (err) {
    return next(err);
  }
}

export async function getMyCaregiverAssignmentsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (req.user!.role !== "hew") {
      return sendError(res, "Only HEWs can view caregiver assignments", 403);
    }
    const assignments = await getMyCaregiverAssignments(req.user!.id);
    return sendSuccess(res, assignments);
  } catch (err) {
    return next(err);
  }
}

export async function uploadAvatarController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.file) {
      return sendError(res, "No file provided", 400);
    }
    const url = await uploadProfileAvatar(
      req.user!.id,
      req.file.buffer,
      req.file.mimetype,
    );
    return sendSuccess(res, { avatar_url: url }, 200);
  } catch (err) {
    return next(err);
  }
}
