type RuntimeEnv = Record<string, string | undefined>;

const SUPABASE_URL_KEYS = ["NEXT_PUBLIC_SUPABASE_URL", "VITE_SUPABASE_URL", "SUPABASE_URL"] as const;
const SUPABASE_PUBLISHABLE_KEY_KEYS = [
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_ANON_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
] as const;
const SUPABASE_SERVICE_ROLE_KEY_KEYS = ["SUPABASE_SERVICE_ROLE_KEY"] as const;

function missingSupabaseEnvError(keys: readonly string[]): Error {
  return new Error(
    `Missing Supabase environment variable(s): ${keys.join(
      " or ",
    )}. Set the VITE_* values for the browser and SUPABASE_* values for server/Cloudflare.`,
  );
}

export function getSupabasePublicConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const publishableKey = 
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 
    process.env.VITE_SUPABASE_ANON_KEY || 
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || 
    process.env.SUPABASE_ANON_KEY || 
    process.env.SUPABASE_PUBLISHABLE_KEY;

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!publishableKey) {
    throw missingSupabaseEnvError(SUPABASE_PUBLISHABLE_KEY_KEYS);
  }

  return { url, publishableKey };
}

export function getSupabaseAdminConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!serviceRoleKey) {
    throw missingSupabaseEnvError(SUPABASE_SERVICE_ROLE_KEY_KEYS);
  }

  return { url, serviceRoleKey };
}
