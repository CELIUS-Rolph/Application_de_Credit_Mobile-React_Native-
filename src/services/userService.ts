// import { supabase } from "./supabase";

// // 🔎 LISTE
// export const getUsers = async () => {
//   const { data, error } = await supabase
//     .from("users")
//     .select("*")
//     .order("created_at", { ascending: false });

//   if (error) throw error;
//   return data;
// };

// // ➕ CREATE
// export const createUser = async (
//   username: string,
//   email: string,
//   password: string,
//   role: "ADMIN" | "CLIENT"
// ) => {
//   const { data, error } = await supabase.auth.signUp({
//     email,
//     password,
//   });

//   if (error) throw error;

//   const user = data.user;

//   if (!user?.id) {
//     throw new Error("Utilisateur non créé");
//   }

//   const { error: insertError } = await supabase.from("users").insert([
//     {
//       id: user.id,
//       username,
//       email,
//       role,
//       is_active: true,
//     },
//   ]);

//   if (insertError) throw insertError;

//   return user;
// };

// // 🔄 ACTIVER / DÉSACTIVER
// export const toggleUserStatus = async (
//   userId: string,
//   isActive: boolean
// ) => {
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

// ➕ CREATE (préserve la session de l'utilisateur connecté)
export const createUser = async (
  username: string,
  email: string,
  password: string,
  role: "ADMIN" | "CLIENT"
) => {
  // 1. Sauvegarder la session actuelle (SUPER ADMIN ou ADMIN)
  const { data: { session: currentSession } } = await supabase.auth.getSession();

  // 2. Créer le nouvel utilisateur via signUp (cette action écrase la session)
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) throw error;

  const user = data.user;

  if (!user?.id) {
    throw new Error("Utilisateur non créé");
  }

  // 3. Restaurer immédiatement la session précédente
  if (currentSession) {
    await supabase.auth.setSession(currentSession);
  }

  // 4. Insérer l'utilisateur dans la table users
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