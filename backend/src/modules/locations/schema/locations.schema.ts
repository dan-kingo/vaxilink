import { z } from "zod";

export const listQuerySchema = z.object({
  q: z.string().optional(),
  page: z.string().optional(),
  limit: z.string().optional(),
  regionId: z.string().uuid().optional(),
  regionCode: z.string().optional(),
  zoneId: z.string().uuid().optional(),
  zoneCode: z.string().optional(),
  woredaId: z.string().uuid().optional(),
  woredaCode: z.string().optional(),
});
