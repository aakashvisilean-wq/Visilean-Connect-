import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Auto-detect: if credentials are placeholders or missing, use mock data instead
export const MOCK_MODE =
  !supabaseUrl ||
  !supabaseAnonKey ||
  supabaseUrl.includes('YOUR_PROJECT') ||
  supabaseAnonKey.includes('YOUR_ANON');

if (MOCK_MODE) {
  console.info(
    '%c VisiLean Connect — Mock Mode %c\n' +
      'Supabase credentials not configured. Running with local mock data.\n' +
      'To connect Supabase: update frontend/.env.local with your project URL and anon key.',
    'background: #1793E6; color: white; font-weight: bold; padding: 2px 8px; border-radius: 4px;',
    'color: #666;'
  );
}

export const supabase = createClient(
  MOCK_MODE ? 'https://placeholder.supabase.co' : supabaseUrl,
  MOCK_MODE ? 'placeholder-key' : supabaseAnonKey
);
