type RuntimeEnv = Record<string, string | undefined>;

const SUPABASE_URL_KEYS = ["VITE_SUPABASE_URL", "SUPABASE_URL"] as const;
const SUPABASE_PUBLISHABLE_KEY_KEYS = [
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_ANON_KEY",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_ANON_KEY",
] as const;
const SUPABASE_SERVICE_ROLE_KEY_KEYS = ["SUPABASE_SERVICE_ROLE_KEY"] as const;

function readProcessEnv(): RuntimeEnv {
  const runtimeProcess = globalThis.process as { env?: RuntimeEnv } | undefined;
  return runtimeProcess?.env ?? {};
}

function readViteEnv(): RuntimeEnv {
  return import.meta.env as RuntimeEnv;
}

function firstEnvValue(keys: readonly string[]): string | undefined {
  const viteEnv = readViteEnv();
  const processEnv = readProcessEnv();

  for (const key of keys) {
    const value = viteEnv[key] ?? processEnv[key];
    if (value) return value;
  }

  return undefined;
}

function missingSupabaseEnvError(keys: readonly string[]): Error {
  return new Error(
    `Missing Supabase environment variable(s): ${keys.join(
      " or ",
    )}. Set the VITE_* values for the browser and SUPABASE_* values for server/Cloudflare.`,
  );
}

export function getSupabasePublicConfig() {
  const url = firstEnvValue(SUPABASE_URL_KEYS);
  const publishableKey = firstEnvValue(SUPABASE_PUBLISHABLE_KEY_KEYS);

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!publishableKey) {
    throw missingSupabaseEnvError(SUPABASE_PUBLISHABLE_KEY_KEYS);
  }

  return { url, publishableKey };
}

export function getSupabaseAdminConfig() {
  const url = firstEnvValue(SUPABASE_URL_KEYS);
  const serviceRoleKey = firstEnvValue(SUPABASE_SERVICE_ROLE_KEY_KEYS);

  if (!url) {
    throw missingSupabaseEnvError(SUPABASE_URL_KEYS);
  }

  if (!serviceRoleKey) {
    throw missingSupabaseEnvError(SUPABASE_SERVICE_ROLE_KEY_KEYS);
  }

  return { url, serviceRoleKey };
}
