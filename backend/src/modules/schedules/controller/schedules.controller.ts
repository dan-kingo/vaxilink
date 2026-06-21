import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createScheduleRule,
  getScheduleRuleById,
  listScheduleRules,
  updateScheduleRule,
  deleteScheduleRule,
  computeChildSchedule,
} from "../services/schedules.service.js";
import {
  createScheduleRuleSchema,
  updateScheduleRuleSchema,
  computeScheduleQuerySchema,
  listScheduleRulesQuerySchema,
} from "../schema/schedules.schema.js";
import { assertCanAccessChild } from "../../../shared/utils/access.js";

export async function createScheduleRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createScheduleRuleSchema.parse(req.body);
    const rule = await createScheduleRule(input);
    return sendSuccess(res, rule, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getScheduleRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const rule = await getScheduleRuleById(id);
    return sendSuccess(res, rule);
  } catch (err) {
    return next(err);
  }
}

export async function listScheduleRulesController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { vaccine_id } = listScheduleRulesQuerySchema.parse(req.query);
    const rules = await listScheduleRules(vaccine_id);
    return sendSuccess(res, rules);
  } catch (err) {
    return next(err);
  }
}

export async function updateScheduleRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateScheduleRuleSchema.parse(req.body);
    const rule = await updateScheduleRule(id, input);
    return sendSuccess(res, rule);
  } catch (err) {
    return next(err);
  }
}

export async function deleteScheduleRuleController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteScheduleRule(id);
    return sendSuccess(res, { message: "Schedule rule deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function computeScheduleController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const { child_id } = computeScheduleQuerySchema.parse(req.query);
    await assertCanAccessChild(req.user!, child_id);
    const schedule = await computeChildSchedule(child_id);
    return sendSuccess(res, schedule);
  } catch (err) {
    return next(err);
  }
}
