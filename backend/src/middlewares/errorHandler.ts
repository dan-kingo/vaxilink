import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

import ApiError from "../errors/ApiError.js";
import { sendError } from "../utils/response.js";

export default function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  // eslint-disable-next-line no-console
  console.error(err);

  if (err instanceof ZodError) {
    const details = err.issues.map((e) => ({
      field: e.path.join("."),
      message: e.message,
    }));
    return sendError(res, "Validation failed", 400, details);
  }

  if (err instanceof ApiError) {
    return sendError(res, err.message, err.status);
  }

  const status = err?.status || 500;
  return sendError(res, err?.message || "Internal Server Error", status);
}
