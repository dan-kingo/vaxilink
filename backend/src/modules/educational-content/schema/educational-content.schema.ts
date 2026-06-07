import { z } from "zod";

export const createContentSchema = z.object({
  title: z.string().min(1).max(255),
  slug: z.string().min(1).max(255),
  body: z.string().min(1),
  category: z.string().max(100).optional(),
  audience: z.enum(["caregiver", "hew", "admin", "all"]).optional().default("all"),
  is_published: z.boolean().optional().default(false),
});

export const updateContentSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  slug: z.string().min(1).max(255).optional(),
  body: z.string().min(1).optional(),
  category: z.string().max(100).optional(),
  audience: z.enum(["caregiver", "hew", "admin", "all"]).optional(),
  is_published: z.boolean().optional(),
});

export const listContentQuerySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val, 10) : 20)),
  audience: z.enum(["caregiver", "hew", "admin", "all"]).optional(),
  is_published: z
    .string()
    .optional()
    .transform((val) => (val === "true" ? true : val === "false" ? false : undefined)),
  category: z.string().optional(),
  search: z.string().optional(),
});
