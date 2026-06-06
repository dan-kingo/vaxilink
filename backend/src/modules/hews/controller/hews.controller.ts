import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  getHewProfileById,
  listHewProfiles,
  updateHewProfile,
  deleteHewProfile,
  createKebeleAssignment,
  listKebeleAssignments,
  updateKebeleAssignment,
  listCaregiverAssignments,
} from "../services/hews.service.js";
import {
  updateHewSchema,
  listHewsQuerySchema,
  createKebeleAssignmentSchema,
  updateKebeleAssignmentSchema,
} from "../schema/hews.schema.js";

export async function getHewController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.params.profileId as string;
    const profile = await getHewProfileById(profileId);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function listHewsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listHewsQuerySchema.parse(req.query);
    const result = await listHewProfiles(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateHewController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.params.profileId as string;
    const input = updateHewSchema.parse(req.body);
    const profile = await updateHewProfile(profileId, input);
    return sendSuccess(res, profile);
  } catch (err) {
    return next(err);
  }
}

export async function deleteHewController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const profileId = req.params.profileId as string;
    await deleteHewProfile(profileId);
    return sendSuccess(res, { message: "HEW profile deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function createKebeleAssignmentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const hewProfileId = req.params.profileId as string;
    const input = createKebeleAssignmentSchema.parse(req.body);
    const assignment = await createKebeleAssignment(hewProfileId, input);
    return sendSuccess(res, assignment, 201);
  } catch (err) {
    return next(err);
  }
}

export async function listKebeleAssignmentsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const hewProfileId = req.params.profileId as string;
    const assignments = await listKebeleAssignments(hewProfileId);
    return sendSuccess(res, assignments);
  } catch (err) {
    return next(err);
  }
}

export async function updateKebeleAssignmentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateKebeleAssignmentSchema.parse(req.body);
    const assignment = await updateKebeleAssignment(id, input);
    return sendSuccess(res, assignment);
  } catch (err) {
    return next(err);
  }
}

export async function listCaregiverAssignmentsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const hewProfileId = req.params.profileId as string;
    const assignments = await listCaregiverAssignments(hewProfileId);
    return sendSuccess(res, assignments);
  } catch (err) {
    return next(err);
  }
}
