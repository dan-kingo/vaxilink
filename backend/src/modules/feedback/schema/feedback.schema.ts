import { z } from "zod";

export const feedbackStatusSchema = z.enum([
  "new",
  "pending",
  "in_progress",
  "resolved",
]);

export const feedbackPrioritySchema = z.enum(["high", "medium", "low"]);

export const createFeedbackSchema = z.object({
  category: z.string().min(1).max(100),
  subject: z.string().min(1).max(255),
  message: z.string().min(1).max(5000),
  priority: feedbackPrioritySchema.optional(),
});

export const updateMyFeedbackSchema = z.object({
  category: z.string().min(1).max(100).optional(),
  subject: z.string().min(1).max(255).optional(),
  message: z.string().min(1).max(5000).optional(),
});

export const resolveFeedbackSchema = z.object({
  status: feedbackStatusSchema.optional(),
  resolution_notes: z.string().max(5000).nullish(),
});

export const changeStatusSchema = z.object({
  status: feedbackStatusSchema,
  note: z.string().max(5000).optional(),
});

export const resolutionNotesSchema = z.object({
  resolution_notes: z.string().max(5000).nullable(),
});

export const escalateSchema = z.object({
  note: z.string().max(5000).optional(),
});

export const addMessageSchema = z.object({
  body: z.string().min(1).max(5000),
});

export const listFeedbackQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  status: feedbackStatusSchema.optional(),
  category: z.string().optional(),
  priority: feedbackPrioritySchema.optional(),
  q: z.string().optional(),
  submitted_by: z.string().uuid().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export const feedbackStatsQuerySchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});
