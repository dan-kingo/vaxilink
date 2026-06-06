import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createClinic,
  getClinicById,
  listClinics,
  findNearbyClinics,
  updateClinic,
  deleteClinic,
  bulkCreateClinics,
  parseCsvBuffer,
} from "../services/clinics.service.js";
import {
  createClinicSchema,
  updateClinicSchema,
  listClinicsQuerySchema,
  nearbyClinicsQuerySchema,
} from "../schema/clinics.schema.js";

export async function createClinicController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createClinicSchema.parse(req.body);
    const clinic = await createClinic(input);
    return sendSuccess(res, clinic, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getClinicController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
    const lon = req.query.lon ? parseFloat(req.query.lon as string) : undefined;
    const clinic = await getClinicById(id, lat, lon);
    return sendSuccess(res, clinic);
  } catch (err) {
    return next(err);
  }
}

export async function listClinicsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listClinicsQuerySchema.parse(req.query);
    const result = await listClinics(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function nearbyClinicsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = nearbyClinicsQuerySchema.parse(req.query);
    const clinics = await findNearbyClinics(params);
    return sendSuccess(res, clinics);
  } catch (err) {
    return next(err);
  }
}

export async function updateClinicController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateClinicSchema.parse(req.body);
    const clinic = await updateClinic(id, input);
    return sendSuccess(res, clinic);
  } catch (err) {
    return next(err);
  }
}

export async function deleteClinicController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteClinic(id);
    return sendSuccess(res, { message: "Clinic deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function uploadClinicsCsvController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.file) {
      return sendSuccess(res, { inserted: 0, message: "No file uploaded" });
    }
    const rows = parseCsvBuffer(req.file.buffer);
    if (rows.length === 0) {
      return sendSuccess(res, { inserted: 0, message: "No valid rows found in CSV" });
    }
    const inserted = await bulkCreateClinics(rows);
    return sendSuccess(res, {
      inserted,
      total: rows.length,
      message: `Inserted ${inserted} of ${rows.length} clinics`,
    }, 201);
  } catch (err) {
    return next(err);
  }
}
