import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.string().optional(),
  SUPABASE_URL: z.string().url().optional(),
  SUPABASE_ANON_KEY: z.string().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  JWT_SECRET: z.string().min(10).optional(),
  SENTRY_DSN: z.string().url().optional(),
  EXPO_ACCESS_TOKEN: z.string().optional(),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // Log formatted errors for developer visibility, then throw to fail fast.
  // eslint-disable-next-line no-console
  console.error("Invalid environment variables:", parsed.error.format());
  throw new Error("Invalid environment configuration");
}

const env = parsed.data;

// Require Supabase credentials (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY) for server operations.
if (!(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY)) {
  // eslint-disable-next-line no-console
  console.error(
    "Missing Supabase configuration: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
  );
  throw new Error("Missing Supabase configuration");
}

const config = {
  env: env.NODE_ENV,
  port: env.PORT ? Number(env.PORT) : 5000,
  supabaseUrl: env.SUPABASE_URL,
  supabaseAnonKey: env.SUPABASE_ANON_KEY ?? null,
  supabaseServiceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY ?? null,
  jwtSecret: env.JWT_SECRET ?? null,
  sentryDsn: env.SENTRY_DSN ?? null,
  expoAccessToken: env.EXPO_ACCESS_TOKEN ?? null,
} as const;

export default config;
