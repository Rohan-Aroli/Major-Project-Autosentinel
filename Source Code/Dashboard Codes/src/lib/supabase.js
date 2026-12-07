import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https";

const supabaseAnonKey =
""
export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
);