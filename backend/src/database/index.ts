import { createClient, SupabaseClient } from "@supabase/supabase-js";
import config from "../config/index.js";

let supabase: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (supabase) return supabase;

  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw new Error(
      "Supabase configuration missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  supabase = createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });

  return supabase;
}

/**
 * Creates a brand-new, isolated Supabase client for auth flows
 * (signInWithPassword, setSession, signOut, etc.).
 *
 * These operations mutate the client's in-memory auth session. Running them on
 * the shared service-role singleton downgrades it from `service_role` to the
 * logged-in user's `authenticated` role, which then makes every later query hit
 * RLS. Use a throwaway client per auth operation to keep the singleton clean.
 */
export function createAuthClient(): SupabaseClient {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) {
    throw new Error(
      "Supabase configuration missing. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createClient(config.supabaseUrl, config.supabaseServiceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export default {
  getClient: getSupabaseClient,
};
