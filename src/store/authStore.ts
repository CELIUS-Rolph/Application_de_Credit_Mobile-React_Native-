import AsyncStorage from "@react-native-async-storage/async-storage";

let listeners: Function[] = [];

/* =========================
   🔔 SUBSCRIBE (CORRIGÉ)
========================= */
export const subscribe = (callback: Function) => {
  listeners.push(callback);

  // 🔥 retourner unsubscribe (TRÈS IMPORTANT)
  return () => {
    listeners = listeners.filter((l) => l !== callback);
  };
};

/* =========================
   🔔 NOTIFY
========================= */
export const notify = () => {
  listeners.forEach((cb) => cb());
};

/* =========================
   💾 SAVE USER
========================= */
export const saveUser = async (user: any) => {
  try {
    await AsyncStorage.setItem("user", JSON.stringify(user));
    notify(); // 🔥 mise à jour globale
  } catch (error) {
    console.log("Erreur saveUser:", error);
  }
};

/* =========================
   📥 GET USER
========================= */
export const getUser = async () => {
  try {
    const user = await AsyncStorage.getItem("user");
    return user ? JSON.parse(user) : null;
  } catch (error) {
    console.log("Erreur getUser:", error);
    return null;
  }
};

/* =========================
   🚪 LOGOUT
========================= */
export const logout = async () => {
  try {
    await AsyncStorage.removeItem("user");
    notify(); // 🔥 refresh UI
  } catch (error) {
    console.log("Erreur logout:", error);
  }
};