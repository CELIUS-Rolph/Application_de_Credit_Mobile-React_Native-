import { supabase } from "./supabase";

/* =========================
   📦 GET CREDITS PAR CLIENT
========================= */
export const getCreditsByClient = async (clientId: string) => {
  const { data, error } = await supabase
    .from("credits")
    .select("*")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
};

/* =========================
   📊 TOTAL CRÉDIT CLIENT
========================= */
export const getTotalCredits = async (clientId: string) => {
  const { data, error } = await supabase
    .from("credits")
    .select("total_amount")
    .eq("client_id", clientId)
    .eq("is_active", true);

  if (error) throw error;

  const safeData = data || [];

  const total = safeData.reduce(
    (sum, c) => sum + Number(c.total_amount || 0),
    0
  );

  return total;
};

/* =========================
   ➕ CREATE CREDIT
========================= */
export const createCredit = async (
  clientId: string,
  product: string,
  quantity: number,
  unitPrice: number
) => {
  const totalAmount = quantity * unitPrice;

  const totalExisting = await getTotalCredits(clientId);

  if (totalExisting + totalAmount > 100000) {
    throw new Error("Limite dépassée (100000 GdessS max par client)");
  }

  const { error } = await supabase.from("credits").insert([
    {
      client_id: clientId,
      product,
      quantity,
      unit_price: unitPrice,
      total_amount: totalAmount,
      is_active: true,
    },
  ]);

  if (error) throw error;
};

/* =========================
   ❌ ACTIVER / DÉSACTIVER
========================= */
export const toggleCreditStatus = async (
  id: string,
  isActive: boolean
) => {
  const { error } = await supabase
    .from("credits")
    .update({ is_active: isActive })
    .eq("id", id);

  if (error) throw error;
};

/* =========================
   📦 TOUS LES CRÉDITS
========================= */
export const getAllCredits = async () => {
  const { data, error } = await supabase
    .from("credits")
    .select("*");

  if (error) throw error;

  return data || []; // 🔥 IMPORTANT
};

/* =========================
   📊 STATS GLOBAL AVEC PAIEMENTS
========================= */
export const getCreditsStats = async () => {
  try {
    const { data: credits } = await supabase
      .from("credits")
      .select("id, total_amount, is_active");

    const { data: payments } = await supabase
      .from("payments")
      .select("credit_id, amount");

    const creditsList = credits || [];
    const paymentsList = payments || [];

    const totalCredits = creditsList.reduce(
      (sum, c) => sum + Number(c.total_amount || 0),
      0
    );

    const totalPaid = paymentsList.reduce(
      (sum, p) => sum + Number(p.amount || 0),
      0
    );

    const activeCredits = creditsList
      .filter((c) => c.is_active)
      .reduce((sum, c) => sum + Number(c.total_amount || 0), 0);

    return {
      totalCredits,
      totalPaid,
      remaining: totalCredits - totalPaid,
      activeCredits,
      count: creditsList.length,
    };
  } catch (error) {
    console.log("Erreur stats:", error);

    return {
      totalCredits: 0,
      totalPaid: 0,
      remaining: 0,
      activeCredits: 0,
      count: 0,
    };
  }
};