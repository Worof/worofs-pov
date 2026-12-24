/** Both values are public by design: what a visitor may read or change is decided by the database rules, not by hiding these. */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const cmsReady = Boolean(SUPABASE_URL && SUPABASE_KEY);
