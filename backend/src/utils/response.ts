import type { Response } from "express";

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
  details?: unknown;
};

export function sendSuccess<T>(res: Response, data: T, status = 200) {
  const payload: ApiResponse<T> = { success: true, data };
  return res.status(status).json(payload);
}

export function sendError(res: Response, message: string, status = 500, details?: unknown) {
  const payload: ApiResponse<null> = { success: false, error: message, details };
  return res.status(status).json(payload);
}
