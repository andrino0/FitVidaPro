import { createClient } from "@supabase/supabase-js";

// Chave publishable: pode ser usada no aplicativo. Nunca coloque aqui
// a chave service_role ou qualquer segredo administrativo.
const SUPABASE_URL = "https://lmmbfdblghqmxkvxbacr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_lw0TsG6Y_Ce_ek4KpUNh3Q_Yx6HqnxO";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  }
});
