import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import { processSync } from "../services/sync.service.js";
import { syncRequestSchema } from "../schema/sync.schema.js";

export async function syncController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = syncRequestSchema.parse(req.body);
    const result = await processSync(input, req.user!);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
