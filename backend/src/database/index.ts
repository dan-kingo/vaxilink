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

export default {
  getClient: getSupabaseClient,
};
