import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  getAreaTree,
  getCoverage,
  getCoverageTrend,
  getDefaulters,
  getOverview,
  getRecentActivity,
  getZeroDoseChildren,
} from "../services/analytics.service.js";
import { getZeroDoseHeatmap } from "../services/heatmap.service.js";
import {
  activityQuerySchema,
  coverageQuerySchema,
  coverageTrendQuerySchema,
  defaulterQuerySchema,
  heatmapQuerySchema,
  overviewQuerySchema,
  zeroDoseQuerySchema,
} from "../schema/analytics.schema.js";

export async function overviewController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { start_date, end_date } = overviewQuerySchema.parse(req.query);
    const stats = await getOverview(start_date, end_date);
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
    const { level, parent_id, start_date, end_date } = coverageQuerySchema.parse(req.query);
    const coverage = await getCoverage(level, parent_id, start_date, end_date);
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

export async function coverageTrendController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { period, start_date, end_date, region_id, zone_id, woreda_id } =
      coverageTrendQuerySchema.parse(req.query);
    const data = await getCoverageTrend(
      period,
      start_date,
      end_date,
      region_id,
      zone_id,
      woreda_id,
    );
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}

export async function recentActivityController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { limit, start_date, end_date } = activityQuerySchema.parse(req.query);
    const data = await getRecentActivity(limit, start_date, end_date);
    return sendSuccess(res, data);
  } catch (err) {
    return next(err);
  }
}
