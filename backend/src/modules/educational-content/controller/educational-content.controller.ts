import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import {
  createContent,
  getContentById,
  listContent,
  updateContent,
  uploadContentMedia,
  deleteContent,
  publishContent,
  unpublishContent,
} from "../services/educational-content.service.js";
import {
  createContentSchema,
  updateContentSchema,
  listContentQuerySchema,
} from "../schema/educational-content.schema.js";
import { uploadEducationalMedia } from "../../../services/storage.js";
import ApiError from "../../../errors/ApiError.js";

export async function createContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const input = createContentSchema.parse(req.body);
    const content = await createContent(input, req.user!.id);
    return sendSuccess(res, content, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const content = await getContentById(id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function listContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const params = listContentQuerySchema.parse(req.query);
    const result = await listContent(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function uploadContentMediaController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const mediaType = req.body.mediaType as string | undefined;

    if (!mediaType || !["image", "audio", "video"].includes(mediaType)) {
      throw new ApiError("mediaType must be 'image', 'audio', or 'video'", 400);
    }

    if (!req.file) {
      throw new ApiError("Media file is required", 400);
    }

    const url = await uploadEducationalMedia(id, req.file.buffer, req.file.mimetype);
    const content = await uploadContentMedia(id, mediaType as "image" | "audio" | "video", url);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function updateContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const input = updateContentSchema.parse(req.body);
    const content = await updateContent(id, input);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function deleteContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    await deleteContent(id);
    return sendSuccess(res, { message: "Content deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function publishContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const content = await publishContent(id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function unpublishContentController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const id = req.params.id as string;
    const content = await unpublishContent(id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}
