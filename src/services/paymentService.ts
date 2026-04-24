import { supabase } from "./supabase";

/* =========================
   📦 GET PAYMENTS
========================= */
export const getPaymentsByCredit = async (creditId: string) => {
  const { data, error } = await supabase
    .from("payments")
    .select("*")
    .eq("credit_id", creditId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
};

/* =========================
   💰 TOTAL PAYÉ
========================= */
export const getTotalPaid = async (creditId: string) => {
  const payments = await getPaymentsByCredit(creditId);

  return payments.reduce(
    (sum, p) => sum + Number(p.amount || 0),
    0
  );
};

/* =========================
   📊 STATUS NORMALISÉ
========================= */
export const getCreditStatus = (
  total: number,
  paid: number
) => {
  if (paid <= 0) return "IMPAYE";
  if (paid < total) return "PARTIEL";
  return "PAYE";
};

/* =========================
   ➕ CREATE PAYMENT
========================= */
export const createPayment = async (
  creditId: string,
  amount: number
) => {
  const user = (await supabase.auth.getUser()).data.user;

  const { error } = await supabase.from("payments").insert([
    {
      credit_id: creditId,
      amount,
      created_by: user?.id,
    },
  ]);

  if (error) throw error;
};

/* =========================
   🔐 CHECK PAYMENT
========================= */
export const canPayCredit = async (credit: any) => {
  const paid = await getTotalPaid(credit.id);
  const total = Number(credit.total_amount);

  return {
    paid,
    remaining: total - paid,
    canPay: paid < total,
  };
};

/* =========================
   📊 GLOBAL DASHBOARD
========================= */
export const getFinancialDashboard = async () => {
  const { data: payments } = await supabase
    .from("payments")
    .select("amount");

  const { data: credits } = await supabase
    .from("credits")
    .select("total_amount");

  const totalPaid =
    payments?.reduce((s, p) => s + Number(p.amount), 0) || 0;

  const totalCredits =
    credits?.reduce((s, c) => s + Number(c.total_amount), 0) || 0;

  return {
    totalPaid,
    totalCredits,
    remaining: totalCredits - totalPaid,
  };
};