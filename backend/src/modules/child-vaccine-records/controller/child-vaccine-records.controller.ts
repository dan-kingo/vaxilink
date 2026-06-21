import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createVaccineRecord,
  listVaccineRecords,
} from "../services/child-vaccine-records.service.js";
import {
  createVaccineRecordSchema,
  listVaccineRecordsQuerySchema,
} from "../schema/child-vaccine-records.schema.js";
import { assertCanAccessChild } from "../../../shared/utils/access.js";

export async function createVaccineRecordController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createVaccineRecordSchema.parse({ ...req.body, child_id: req.params.childId });
    await assertCanAccessChild(req.user!, input.child_id);
    const record = await createVaccineRecord(input, req.user?.id);
    return sendSuccess(res, record, 201);
  } catch (err) {
    return next(err);
  }
}

export async function listVaccineRecordsController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { child_id } = listVaccineRecordsQuerySchema.parse({ child_id: req.params.childId });
    await assertCanAccessChild(req.user!, child_id);
    const records = await listVaccineRecords(child_id);
    return sendSuccess(res, records);
  } catch (err) {
    return next(err);
  }
}
