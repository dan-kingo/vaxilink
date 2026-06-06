import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createVaccine,
  getVaccineById,
  listVaccines,
  updateVaccine,
  deleteVaccine,
} from "../services/vaccines.service.js";
import {
  createVaccineSchema,
  updateVaccineSchema,
} from "../schema/vaccines.schema.js";

export async function createVaccineController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createVaccineSchema.parse(req.body);
    const vaccine = await createVaccine(input);
    return sendSuccess(res, vaccine, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getVaccineController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const vaccine = await getVaccineById(id);
    return sendSuccess(res, vaccine);
  } catch (err) {
    return next(err);
  }
}

export async function listVaccinesController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const vaccines = await listVaccines();
    return sendSuccess(res, vaccines);
  } catch (err) {
    return next(err);
  }
}

export async function updateVaccineController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateVaccineSchema.parse(req.body);
    const vaccine = await updateVaccine(id, input);
    return sendSuccess(res, vaccine);
  } catch (err) {
    return next(err);
  }
}

export async function deleteVaccineController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteVaccine(id);
    return sendSuccess(res, { message: "Vaccine deleted successfully" });
  } catch (err) {
    return next(err);
  }
}
