import { supabase } from "./supabase";

/* =========================
   📦 LISTE CLIENTS
========================= */
export const getClients = async () => {
  const { data, error } = await supabase
    .from("clients")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
};

/* =========================
   ➕ CREATE CLIENT + AUTH
========================= */
export const createClient = async (
  fullname: string,
  phone: string,
  address: string,
  email: string
) => {
  // 🔎 vérifier email existant
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("email", email)
    .maybeSingle();

  if (existing) {
    throw new Error("Email déjà utilisé");
  }

  // 🔐 1. créer auth
  const { data: authData, error: authError } =
    await supabase.auth.signUp({
      email,
      password: "CreditAppClient2026",
    });

  if (authError) throw authError;

  const user = authData.user;

  if (!user?.id) {
    throw new Error("Erreur création utilisateur auth");
  }

  // 👤 2. insert users
  const { error: userError } = await supabase
    .from("users")
    .insert([
      {
        id: user.id,
        email,
        role: "CLIENT",
        is_active: true,
      },
    ]);

  if (userError) throw userError;

  // 📦 3. insert clients
  const { error: clientError } = await supabase
    .from("clients")
    .insert([
      {
        fullname,
        phone,
        address,
        email,
        user_id: user.id,
        is_active: true,
      },
    ]);

  if (clientError) throw clientError;

  return { userId: user.id };
};

/* =========================
   🔄 UPDATE CLIENT
========================= */
export const updateClient = async (
  id: string,
  fullname: string,
  phone: string,
  address: string
) => {
  const { error } = await supabase
    .from("clients")
    .update({ fullname, phone, address })
    .eq("id", id);

  if (error) throw error;
};

/* =========================
   ❌ ACTIVER / DÉSACTIVER
   ✅ CORRIGÉ : vérification user_id null
========================= */
export const toggleClientStatus = async (
  id: string,
  isActive: boolean
) => {
  // 🔁 1. update client et récupérer le user_id
  const { data: client, error: clientError } = await supabase
    .from("clients")
    .update({ is_active: isActive })
    .eq("id", id)
    .select("user_id")
    .single();

  if (clientError) throw clientError;

  // 🔁 2. synchroniser users SEULEMENT si user_id existe
  if (client.user_id) {
    const { error: userError } = await supabase
      .from("users")
      .update({ is_active: isActive })
      .eq("id", client.user_id);

    if (userError) throw userError;
  }
};