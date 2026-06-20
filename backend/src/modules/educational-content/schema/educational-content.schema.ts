import { z } from "zod";

const audienceSchema = z.enum(["caregiver", "hew", "admin", "all"]);
const workflowStageSchema = z.enum(["draft", "under_review", "approved", "published"]);

export const createContentSchema = z.object({
  title: z.string().min(1).max(255),
  slug: z.string().min(1).max(255),
  body: z.string().min(1),
  short_description: z.string().max(500).optional(),
  category: z.string().max(100).optional(),
  language: z.string().max(50).optional(),
  audience: audienceSchema.optional().default("all"),
  is_published: z.boolean().optional().default(false),
  thumbnail_url: z.string().url().optional(),
});

export const updateContentSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  slug: z.string().min(1).max(255).optional(),
  body: z.string().min(1).optional(),
  short_description: z.string().max(500).optional(),
  category: z.string().max(100).optional(),
  language: z.string().max(50).optional(),
  audience: audienceSchema.optional(),
  is_published: z.boolean().optional(),
  thumbnail_url: z.string().url().nullish(),
  version_note: z.string().max(500).optional(),
});

export const transitionWorkflowSchema = z.object({
  stage: workflowStageSchema,
  note: z.string().max(500).optional(),
});

export const listContentQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 10)),
  // Accepts a single audience ("caregiver") or a comma-separated list
  // ("caregiver,all"); each value is validated against the audience enum.
  audience: z
    .string()
    .optional()
    .transform((val) =>
      val
        ? val
            .split(",")
            .map((v) => v.trim())
            .filter(Boolean)
        : undefined,
    )
    .pipe(z.array(audienceSchema).optional()),
  is_published: z
    .string()
    .optional()
    .transform((val) => (val === "true" ? true : val === "false" ? false : undefined)),
  category: z.string().optional(),
  language: z.string().optional(),
  search: z.string().optional(),
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});

export const contentStatsQuerySchema = z.object({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});
