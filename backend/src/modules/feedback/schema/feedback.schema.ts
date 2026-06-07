import { z } from "zod";

export const createFeedbackSchema = z.object({
  category: z.string().min(1).max(100),
  subject: z.string().min(1).max(255),
  message: z.string().min(1).max(5000),
});

export const updateMyFeedbackSchema = z.object({
  category: z.string().min(1).max(100).optional(),
  subject: z.string().min(1).max(255).optional(),
  message: z.string().min(1).max(5000).optional(),
});

export const resolveFeedbackSchema = z.object({
  status: z.enum(["open", "in_review", "resolved", "dismissed"]).optional(),
  resolution_notes: z.string().max(5000).nullish(),
});

export const listFeedbackQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  status: z.enum(["open", "in_review", "resolved", "dismissed"]).optional(),
  category: z.string().optional(),
  submitted_by: z.string().uuid().optional(),
});
