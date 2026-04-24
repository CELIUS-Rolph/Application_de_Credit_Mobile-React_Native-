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
// 👤 PROFILE (IMPORTANT)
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