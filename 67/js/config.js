const SUPABASE_URL = "https://jgxdrywmlcysjzwgjcyt.supabase.co";

const SUPABASE_ANON_KEY = "حط مفتاحك هنا";

const supabaseClient = supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);