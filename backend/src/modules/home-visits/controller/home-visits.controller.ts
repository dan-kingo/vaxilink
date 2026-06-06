import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createHomeVisit,
  getHomeVisitById,
  listHomeVisits,
  updateHomeVisit,
  deleteHomeVisit,
  completeHomeVisit,
} from "../services/home-visits.service.js";
import {
  createHomeVisitSchema,
  updateHomeVisitSchema,
  listHomeVisitsQuerySchema,
  completeHomeVisitSchema,
} from "../schema/home-visits.schema.js";

export async function createHomeVisitController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createHomeVisitSchema.parse(req.body);
    const hewProfileId = req.user!.id;
    const visit = await createHomeVisit(input, hewProfileId);
    return sendSuccess(res, visit, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getHomeVisitController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const visit = await getHomeVisitById(id);
    return sendSuccess(res, visit);
  } catch (err) {
    return next(err);
  }
}

export async function listHomeVisitsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listHomeVisitsQuerySchema.parse(req.query);
    const result = await listHomeVisits(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateHomeVisitController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateHomeVisitSchema.parse(req.body);
    const visit = await updateHomeVisit(id, input);
    return sendSuccess(res, visit);
  } catch (err) {
    return next(err);
  }
}

export async function deleteHomeVisitController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteHomeVisit(id);
    return sendSuccess(res, { message: "Home visit deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function completeHomeVisitController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const { notes } = completeHomeVisitSchema.parse(req.body);
    const visit = await completeHomeVisit(id, notes);
    return sendSuccess(res, visit);
  } catch (err) {
    return next(err);
  }
}
