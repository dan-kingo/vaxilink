import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  listRegions,
  listZones,
  listWoredas,
  listKebeles,
} from "../services/locations.service.js";
import { listQuerySchema } from "../schema/locations.schema.js";

export async function regionsController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const data = await listRegions();
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function zonesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = listQuerySchema.parse(req.query);
    const data = await listZones({
      regionId: parsed.regionId,
      regionCode: parsed.regionCode,
    });
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function woredasController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = listQuerySchema.parse(req.query);
    const page = parsed.page ? parseInt(parsed.page, 10) : undefined;
    const limit = parsed.limit ? parseInt(parsed.limit, 10) : undefined;
    const result = await listWoredas({
      zoneId: parsed.zoneId,
      zoneCode: parsed.zoneCode,
      q: parsed.q,
      page,
      limit,
    });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function kebelesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = listQuerySchema.parse(req.query);
    const page = parsed.page ? parseInt(parsed.page, 10) : undefined;
    const limit = parsed.limit ? parseInt(parsed.limit, 10) : undefined;
    const result = await listKebeles({
      woredaId: parsed.woredaId,
      woredaCode: parsed.woredaCode,
      q: parsed.q,
      page,
      limit,
    });
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
