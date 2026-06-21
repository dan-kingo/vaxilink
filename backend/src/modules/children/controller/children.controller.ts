import type { Request, Response, NextFunction } from "express";
import { sendSuccess, sendError } from "../../../utils/response.js";
import ApiError from "../../../errors/ApiError.js";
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
import { assertCanAccessChild, getHewKebeleIds } from "../../../shared/utils/access.js";

export async function createChildController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createChildSchema.parse(req.body);

    // Caregivers may only create children attributed to themselves — never trust
    // a caller-supplied caregiver_profile_id from a caregiver token.
    if (req.user?.role === "caregiver") {
      input.caregiver_profile_id = req.user.id;
    }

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
    await assertCanAccessChild(req.user!, id);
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
    const user = req.user!;

    // Apply mandatory access scoping. Admin sees all; caregiver sees only their
    // own children; HEW sees only children in their assigned kebeles.
    if (user.role === "caregiver") {
      const result = await listChildren({ ...params, restrictCaregiverId: user.id });
      return sendSuccess(res, result);
    }
    if (user.role === "hew") {
      const kebeleIds = await getHewKebeleIds(user.id);
      const result = await listChildren({ ...params, restrictKebeleIds: kebeleIds });
      return sendSuccess(res, result);
    }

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

    // Caregivers may only update their own children; HEWs only children in their
    // assigned kebeles; admins anything.
    await assertCanAccessChild(req.user!, id);

    // Reassigning a child to another caregiver is a controlled operation
    // (household transfer) — caregivers must not move children off their own
    // account, so only HEW/admin may set caregiver_profile_id.
    if (input.caregiver_profile_id !== undefined && req.user?.role === "caregiver") {
      throw new ApiError("Only a HEW or admin may reassign a child's caregiver", 403);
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
    await assertCanAccessChild(req.user!, id);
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
