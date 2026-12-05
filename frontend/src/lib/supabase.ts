import { createClient } from '@supabase/supabase-js';

const SUPABASE_PROJECT_URL = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const SUPABASE_ANON_KEY = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  SUPABASE_PROJECT_URL &&
    SUPABASE_ANON_KEY &&
    !SUPABASE_PROJECT_URL.includes('your-project-id') &&
    !SUPABASE_PROJECT_URL.includes('placeholder')
);

// Use safe placeholder during static CI builds when env vars are not injected yet
export const supabase = createClient(
  SUPABASE_PROJECT_URL || 'https://placeholder.supabase.co',
  SUPABASE_ANON_KEY || 'placeholder-anon-key'
);
