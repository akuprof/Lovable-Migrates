import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { getPortalRuntime } from '@/lib/portal-runtime';

const SUPABASE_URL = getPortalRuntime()?.supabaseUrl ?? import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = getPortalRuntime()?.supabaseKey ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: localStorage,
    persistSession: true,
    autoRefreshToken: true,
  }
});