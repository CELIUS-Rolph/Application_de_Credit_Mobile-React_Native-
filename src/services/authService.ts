import { supabase } from "./supabase";

// =========================
// 🔍 CHECK SYSTEM
// =========================
export const checkIfSystemInitialized = async () => {
  const { data, error } = await supabase.rpc("check_super_admin_exists");
  if (error) {
    console.log("Erreur RPC:", error);
    return false;
  }
  return data;
};

// =========================
// 🔐 REGISTER
// =========================
export const register = async (
  username: string,
  email: string,
  password: string
) => {
  const { data: superAdminExists, error: rpcError } =
    await supabase.rpc("check_super_admin_exists");
  if (rpcError) throw rpcError;

  const role = superAdminExists ? "CLIENT" : "SUPER_ADMIN";

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });
  if (error) throw error;

  const user = data.user;
  if (!user?.id) {
    throw new Error("Utilisateur non créé");
  }

  const { error: insertError } = await supabase.from("users").insert([
    {
      id: user.id,
      username,
      email,
      role,
      is_active: true,
    },
  ]);
  if (insertError) throw insertError;

  return { user, role };
};

// =========================
// 🔐 LOGIN
// =========================
export const login = async (email: string, password: string) => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data.user;
};

// =========================
// 👤 PROFILE
// =========================
export const getUserProfile = async (userId: string) => {
  const { data: user, error: userError } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  if (userError) throw userError;

  const { data: client } = await supabase
    .from("clients")
    .select("is_active")
    .eq("user_id", userId)
    .maybeSingle();

  return {
    ...user,
    is_active: client?.is_active ?? user.is_active ?? true,
  };
};

// =========================
// 🆕 CREATE CLIENT ACCOUNT
// =========================
export const createClientAccount = async (
  fullname: string,
  email: string,
  phone: string,
  address: string,
  password: string = "CreditAppClient2026"
) => {
  // 1️⃣ Sauvegarder la session de l'admin connecté
  const { data: sessionData } = await supabase.auth.getSession();
  const adminSession = sessionData.session;

  // 2️⃣ Créer le client dans auth.users (uniquement, pas de session conservée)
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) throw error;
  const user = data.user;
  if (!user?.id) throw new Error("Utilisateur non créé");

  // 3️⃣ Restaurer immédiatement la session de l'admin
  if (adminSession) {
    await supabase.auth.setSession({
      access_token: adminSession.access_token,
      refresh_token: adminSession.refresh_token,
    });
  }

  // 4️⃣ Insérer dans la table publique users (rôle CLIENT)
  const { error: userInsertError } = await supabase.from("users").insert([
    {
      id: user.id,
      username: fullname,
      email,
      role: "CLIENT",
      is_active: true,
    },
  ]);
  if (userInsertError) throw userInsertError;

  // 5️⃣ Insérer dans la table clients
  const { error: clientInsertError } = await supabase.from("clients").insert([
    {
      user_id: user.id,
      fullname,
      email,
      phone,
      address,
    },
  ]);
  if (clientInsertError) throw clientInsertError;

  return user;
};