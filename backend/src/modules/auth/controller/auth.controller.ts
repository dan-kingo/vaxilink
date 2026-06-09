import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";

import { sendSuccess } from "../../../utils/response.js";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  logoutSchema,
  refreshSchema,
  registerSchema,
  resetPasswordSchema,
} from "../schema/auth.schema.js";
import {
  changePassword,
  forgotPassword,
  login,
  logout,
  refresh,
  register,
  resetPassword,
} from "../services/auth.service.js";

export async function registerController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = registerSchema.parse(req.body);
    const result = await register(input);
    return sendSuccess(res, result, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      console.error("[Register] Validation failed for body:", JSON.stringify(req.body, null, 2));
      console.error("[Register] Zod issues:", JSON.stringify(error.issues, null, 2));
    }
    return next(error);
  }
}

export async function loginController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = loginSchema.parse(req.body);
    const result = await login(input);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}

export async function refreshController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = refreshSchema.parse(req.body);
    const result = await refresh(input);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}

export async function logoutController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = logoutSchema.parse(req.body);
    const result = await logout(input);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}

export async function forgotPasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = forgotPasswordSchema.parse(req.body);
    const result = await forgotPassword(input);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}

export async function changePasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = changePasswordSchema.parse(req.body);
    const result = await changePassword(req.user!.id, input);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}

export async function resetPasswordController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = resetPasswordSchema.parse(req.body);
    const result = await resetPassword(input);
    return sendSuccess(res, result);
  } catch (error) {
    return next(error);
  }
}
