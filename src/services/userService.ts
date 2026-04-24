// import { supabase } from "./supabase";

// // 🔎 Liste des utilisateurs
// export const getUsers = async () => {
//   const { data, error } = await supabase
//     .from("users")
//     .select("*")
//     .order("created_at", { ascending: false });

//   if (error) throw error;
//   return data;
// };

// // ➕ Créer un utilisateur (Admin ou Client)
// export const createUser = async (
//   username: string,
//   email: string,
//   password: string,
//   role: "ADMIN" | "CLIENT"
// ) => {
//   // 1. créer compte auth
//   const { data, error } = await supabase.auth.signUp({
//     email,
//     password,
//   });

//   if (error) throw error;

//   const user = data.user;

//   // 2. insérer dans table users
//   const { error: insertError } = await supabase.from("users").insert([
//     {
//       id: user?.id,
//       username,
//       email,
//       role,
//     },
//   ]);

//   if (insertError) throw insertError;

//   return user;
// };

// // 🔄 Activer / désactiver utilisateur
// export const toggleUserStatus = async (userId: string, isActive: boolean) => {
//   const { error } = await supabase
//     .from("users")
//     .update({ is_active: isActive })
//     .eq("id", userId);

//   if (error) throw error;
// };





import { supabase } from "./supabase";

// 🔎 LISTE
export const getUsers = async () => {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data;
};

// ➕ CREATE
export const createUser = async (
  username: string,
  email: string,
  password: string,
  role: "ADMIN" | "CLIENT"
) => {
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

  return user;
};

// 🔄 ACTIVER / DÉSACTIVER
export const toggleUserStatus = async (
  userId: string,
  isActive: boolean
) => {
  const { error } = await supabase
    .from("users")
    .update({ is_active: isActive })
    .eq("id", userId);

  if (error) throw error;
};