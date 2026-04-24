import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = "https://dznzdnmbvgyilgpsukdh.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR6bnpkbm1idmd5aWxncHN1a2RoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU4Mzk1NjAsImV4cCI6MjA5MTQxNTU2MH0.tRwluB6-YdTmoPqx_ToPMRGwgYj-5XtYY8Q1U_jUxgY";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);