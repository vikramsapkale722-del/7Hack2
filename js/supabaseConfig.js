/**
 * StudyGenius AI — Supabase Public Configuration
 *
 * SETUP: Paste your Supabase Project URL and anon (publishable) public key below.
 * SECURITY: NEVER put your service_role key in any frontend file.
 */

export const SUPABASE_URL = "https://cmujobgplcmbocljbunr.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_MVFggasauKfdPJZUXxu_cQ_ustOekk8";

// Exact pinned @supabase/supabase-js v2 single-file CDN build (2.119.2, released >2 weeks ago)
export const SUPABASE_CDN_URL = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';

export function isSupabaseConfigured() {
  const url = String(SUPABASE_URL || '').trim();
  const key = String(SUPABASE_ANON_KEY || '').trim();
  return (
    Boolean(url) &&
    Boolean(key) &&
    url !== 'YOUR_SUPABASE_URL' &&
    key !== 'YOUR_SUPABASE_ANON_KEY' &&
    key !== 'PASTE_YOUR_ANON_KEY_HERE' &&
    !key.startsWith('PASTE_') &&
    /^https?:\/\//i.test(url)
  );
}
