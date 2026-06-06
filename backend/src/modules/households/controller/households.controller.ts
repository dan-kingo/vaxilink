import type { Request, Response, NextFunction } from "express";
import { sendSuccess, sendError } from "../../../utils/response.js";
import {
  createHousehold,
  getHouseholdById,
  listHouseholds,
  updateHousehold,
  deleteHousehold,
} from "../services/households.service.js";
import {
  createHouseholdSchema,
  updateHouseholdSchema,
  listHouseholdsQuerySchema,
} from "../schema/households.schema.js";

export async function createHouseholdController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createHouseholdSchema.parse(req.body);
    const household = await createHousehold(input);
    return sendSuccess(res, household, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getHouseholdController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const household = await getHouseholdById(id);
    return sendSuccess(res, household);
  } catch (err) {
    return next(err);
  }
}

export async function listHouseholdsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listHouseholdsQuerySchema.parse(req.query);
    const result = await listHouseholds(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateHouseholdController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateHouseholdSchema.parse(req.body);
    const household = await updateHousehold(id, input);
    return sendSuccess(res, household);
  } catch (err) {
    return next(err);
  }
}

export async function deleteHouseholdController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteHousehold(id);
    return sendSuccess(res, { message: "Household deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
