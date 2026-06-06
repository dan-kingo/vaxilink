import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  getOverview,
  getCoverage,
  getZeroDoseChildren,
  getDefaulters,
  getAreaTree,
} from "../services/analytics.service.js";
import { getZeroDoseHeatmap } from "../services/heatmap.service.js";
import {
  coverageQuerySchema,
  zeroDoseQuerySchema,
  defaulterQuerySchema,
  heatmapQuerySchema,
} from "../schema/analytics.schema.js";

export async function overviewController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const stats = await getOverview();
    return sendSuccess(res, stats);
  } catch (err) {
    return next(err);
  }
}

export async function coverageController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { level, parent_id } = coverageQuerySchema.parse(req.query);
    const coverage = await getCoverage(level, parent_id);
    return sendSuccess(res, coverage);
  } catch (err) {
    return next(err);
  }
}

export async function zeroDoseController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = zeroDoseQuerySchema.parse(req.query);
    const result = await getZeroDoseChildren(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function defaulterController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = defaulterQuerySchema.parse(req.query);
    const result = await getDefaulters(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function areaTreeController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const tree = await getAreaTree();
    return sendSuccess(res, tree);
  } catch (err) {
    return next(err);
  }
}

export async function heatmapController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { region_id, zone_id, woreda_id } = heatmapQuerySchema.parse(req.query);
    const data = await getZeroDoseHeatmap(region_id, zone_id, woreda_id);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
