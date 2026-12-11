import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Browser client (anon key only; it is public by design). Null until the env vars are set. */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        // The sign-in page exchanges the OAuth code itself, so it can read the access hook's refusal reason.
        auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      })
    : null;

export const backendConfigured = supabase !== null;
