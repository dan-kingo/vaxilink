import type { Request, Response, NextFunction } from "express";
import { sendSuccess, sendError } from "../../../utils/response.js";
import {
  createChild,
  getChildById,
  listChildren,
  listMyChildren,
  updateChild,
  deactivateChild,
  uploadChildPhoto as uploadChildPhotoService,
} from "../services/children.service.js";
import {
  createChildSchema,
  updateChildSchema,
  listChildrenQuerySchema,
} from "../schema/children.schema.js";

export async function createChildController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createChildSchema.parse(req.body);
    const child = await createChild(input, req.user?.id);
    return sendSuccess(res, child, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getChildController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const child = await getChildById(id);
    return sendSuccess(res, child);
  } catch (err) {
    return next(err);
  }
}

export async function listMyChildrenController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const children = await listMyChildren(req.user!.id, req.user!.role);
    return sendSuccess(res, children);
  } catch (err) {
    return next(err);
  }
}

export async function listChildrenController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listChildrenQuerySchema.parse(req.query);
    const result = await listChildren(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function updateChildController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateChildSchema.parse(req.body);

    if (req.user?.role === "caregiver") {
      const existing = await getChildById(id);
      if (existing.caregiver_profile_id !== req.user.id) {
        return sendError(res, "You can only update your own children", 403);
      }
    }

    const child = await updateChild(id, input);
    return sendSuccess(res, child);
  } catch (err) {
    return next(err);
  }
}

export async function deleteChildController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deactivateChild(id);
    return sendSuccess(res, { message: "Child deactivated successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function uploadChildPhotoController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.file) {
      return sendError(res, "No file provided", 400);
    }
    const id = req.params.id as string;
    const url = await uploadChildPhotoService(
      id,
      req.file.buffer,
      req.file.mimetype,
    );
    return sendSuccess(res, { photo_url: url }, 200);
  } catch (err) {
    return next(err);
  }
}
