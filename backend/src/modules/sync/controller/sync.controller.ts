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
    const profileId = req.user!.id;
    const input = syncRequestSchema.parse(req.body);
    const result = await processSync(input, profileId);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}
