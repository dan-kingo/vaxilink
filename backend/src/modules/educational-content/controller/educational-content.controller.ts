import type { Request, Response, NextFunction } from "express";
import { sendSuccess } from "../../../utils/response.js";
import ApiError from "../../../errors/ApiError.js";
import {
  uploadEducationalMedia,
  uploadContentAttachment as uploadContentAttachmentFile,
} from "../../../services/storage.js";
import {
  createContent,
  getContentById,
  listContent,
  getContentStats,
  updateContent,
  transitionWorkflow,
  incrementContentViews,
  uploadContentMedia,
  setContentThumbnail,
  addContentAttachment,
  deleteContentAttachment,
  deleteContent,
  publishContent,
  unpublishContent,
} from "../services/educational-content.service.js";
import {
  createContentSchema,
  updateContentSchema,
  transitionWorkflowSchema,
  listContentQuerySchema,
  contentStatsQuerySchema,
} from "../schema/educational-content.schema.js";

export async function createContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const input = createContentSchema.parse(req.body);
    const content = await createContent(input, req.user!.id);
    return sendSuccess(res, content, 201);
  } catch (err) {
    return next(err);
  }
}

export async function getContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const content = await getContentById(id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function listContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = listContentQuerySchema.parse(req.query);
    const result = await listContent(params);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function contentStatsController(req: Request, res: Response, next: NextFunction) {
  try {
    const params = contentStatsQuerySchema.parse(req.query);
    const stats = await getContentStats(params);
    return sendSuccess(res, stats);
  } catch (err) {
    return next(err);
  }
}

export async function updateContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const input = updateContentSchema.parse(req.body);
    const content = await updateContent(id, input, req.user!.id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function transitionWorkflowController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const { stage, note } = transitionWorkflowSchema.parse(req.body);
    const content = await transitionWorkflow(id, stage, note, req.user!.id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function incrementViewsController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const result = await incrementContentViews(id);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function uploadContentMediaController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const mediaType = req.body.mediaType as string | undefined;

    if (!mediaType || !["image", "audio", "video"].includes(mediaType)) {
      throw new ApiError("mediaType must be 'image', 'audio', or 'video'", 400);
    }
    if (!req.file) throw new ApiError("Media file is required", 400);

    const url = await uploadEducationalMedia(id, req.file.buffer, req.file.mimetype);
    const content = await uploadContentMedia(id, mediaType as "image" | "audio" | "video", url);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function uploadThumbnailController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    if (!req.file) throw new ApiError("Thumbnail file is required", 400);

    const url = await uploadContentAttachmentFile(
      id,
      req.file.originalname,
      req.file.buffer,
      req.file.mimetype,
    );
    const content = await setContentThumbnail(id, url);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function addAttachmentController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    if (!req.file) throw new ApiError("No file provided", 400);

    const url = await uploadContentAttachmentFile(
      id,
      req.file.originalname,
      req.file.buffer,
      req.file.mimetype,
    );
    const attachment = await addContentAttachment(
      id,
      {
        file_name: req.file.originalname,
        file_url: url,
        file_size: req.file.size,
        content_type: req.file.mimetype,
      },
      req.user!.id,
    );
    return sendSuccess(res, attachment, 201);
  } catch (err) {
    return next(err);
  }
}

export async function deleteAttachmentController(req: Request, res: Response, next: NextFunction) {
  try {
    const attachmentId = req.params.attachmentId as string;
    await deleteContentAttachment(attachmentId);
    return sendSuccess(res, { message: "Attachment removed" });
  } catch (err) {
    return next(err);
  }
}

export async function deleteContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    await deleteContent(id);
    return sendSuccess(res, { message: "Content deleted successfully" });
  } catch (err) {
    return next(err);
  }
}

export async function publishContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const content = await publishContent(id, req.user!.id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}

export async function unpublishContentController(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const content = await unpublishContent(id);
    return sendSuccess(res, content);
  } catch (err) {
    return next(err);
  }
}
