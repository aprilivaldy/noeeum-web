import { createClient } from '@supabase/supabase-js';

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

if (!rawSupabaseUrl || !supabaseKey) {
  throw new Error(
    'Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY di file .env.local.'
  );
}

let supabaseUrl = rawSupabaseUrl;
try {
  supabaseUrl = new URL(rawSupabaseUrl).origin;
} catch {
  // Keep raw string so createClient can surface a clear invalid URL error.
}

export const supabase = createClient(supabaseUrl, supabaseKey);
