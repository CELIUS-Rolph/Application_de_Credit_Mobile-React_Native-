// import { useEffect, useState, useCallback } from "react";
// import { View, Text, FlatList, ActivityIndicator, StyleSheet, RefreshControl } from "react-native";
// import { useFocusEffect } from "@react-navigation/native";
// import { supabase } from "../../services/supabase";

// export default function ClientPaymentsScreen() {
//   const [payments, setPayments] = useState<any[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   const loadPayments = async () => {
//     try {
//       setLoading(true);
//       const { data: { user } } = await supabase.auth.getUser();
//       if (!user) return;

//       const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
//       if (!client) return;

//       const { data: credits } = await supabase.from("credits").select("id").eq("client_id", client.id);
//       if (!credits?.length) { setPayments([]); return; }

//       const { data: paymentsData } = await supabase
//         .from("payments")
//         .select("amount, created_at, credit_id, credits(product)")
//         .in("credit_id", credits.map(c => c.id))
//         .order("created_at", { ascending: false });

//       setPayments(paymentsData || []);
//     } catch (error) {
//       console.log(error);
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useFocusEffect(useCallback(() => { loadPayments(); }, []));

//   if (loading && !refreshing) {
//     return <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>;
//   }

//   return (
//     <View style={styles.container}>
//       <FlatList
//         data={payments}
//         keyExtractor={(item, index) => `${item.credit_id}-${index}`}
//         contentContainerStyle={styles.listContent}
//         refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); loadPayments(); }} />}
//         renderItem={({ item }) => (
//           <View style={styles.card}>
//             <Text style={styles.product}>{item.credits?.product || "Crédit"}</Text>
//             <Text style={styles.amount}>+ {Number(item.amount).toLocaleString()} GDE</Text>
//             <Text style={styles.date}>{new Date(item.created_at).toLocaleDateString('fr-FR')}</Text>
//           </View>
//         )}
//         ListEmptyComponent={<Text style={styles.empty}>Aucun paiement</Text>}
//       />
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: { flex: 1, backgroundColor: '#f8fafc' },
//   center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
//   listContent: { padding: 20 },
//   card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 12, elevation: 2 },
//   product: { fontSize: 16, fontWeight: '600' },
//   amount: { fontSize: 18, fontWeight: '700', color: '#10b981', marginTop: 6 },
//   date: { marginTop: 6, color: '#64748b' },
//   empty: { textAlign: 'center', marginTop: 40, color: '#94a3b8' },
// });


























import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  Alert,
  Dimensions,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase } from "../../services/supabase";

const { width } = Dimensions.get("window");

export default function ClientPaymentsScreen() {
  const [payments, setPayments] = useState<any[]>([]);
  const [totalAmount, setTotalAmount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPayments = async () => {
    try {
      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: client } = await supabase
        .from("clients")
        .select("id")
        .eq("user_id", user.id)
        .single();
      if (!client) return;

      const { data: credits } = await supabase
        .from("credits")
        .select("id")
        .eq("client_id", client.id);
      if (!credits?.length) {
        setPayments([]);
        setTotalAmount(0);
        return;
      }

      const { data: paymentsData } = await supabase
        .from("payments")
        .select("amount, created_at, credit_id, credits(product), id")
        .in(
          "credit_id",
          credits.map((c) => c.id)
        )
        .order("created_at", { ascending: false });

      setPayments(paymentsData || []);
      setTotalAmount(
        (paymentsData || []).reduce((sum, p) => sum + Number(p.amount), 0)
      );
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPayments();
    }, [])
  );

  const generateReceiptPDF = async (payment: any) => {
    try {
      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; background: #f8fafc; }
            .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .section-title { color: #1e293b; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
            .info-row { display: flex; margin-bottom: 12px; }
            .info-label { width: 150px; color: #64748b; font-weight: 500; }
            .info-value { color: #1e293b; font-weight: 600; flex: 1; }
            .amount-box { background: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px; }
            .amount { font-size: 36px; font-weight: bold; color: #10b981; }
            .amount-label { color: #64748b; font-size: 14px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 40px; color: #94a3b8; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🧾 ROLPH APP DE CREDIT</h1>
            <p>Reçu de paiement</p>
          </div>
          
          <div class="card">
            <div class="section-title">📌 Détails</div>
            <div class="info-row">
              <span class="info-label">Produit</span>
              <span class="info-value">${payment.credits?.product || "Non spécifié"}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Date</span>
              <span class="info-value">${new Date(payment.created_at).toLocaleDateString("fr-FR")}</span>
            </div>
          </div>

          <div class="card">
            <div class="amount-box">
              <div class="amount">${Number(payment.amount).toLocaleString()} GDE</div>
              <div class="amount-label">Montant payé</div>
            </div>
          </div>

          <div class="footer">
            Document généré le ${new Date().toLocaleDateString("fr-FR")} - ROLPH APP DE CREDIT v1.0
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error: any) {
      console.log(error);
      Alert.alert("Erreur", "Impossible de générer le PDF");
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  const renderItem = ({ item }: any) => (
    <View style={styles.card}>
      <LinearGradient
        colors={["#ffffff", "#f0fdf4"]}
        style={styles.cardGradient}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.product}>
              {item.credits?.product || "Crédit"}
            </Text>
            <Text style={styles.date}>
              {new Date(item.created_at).toLocaleDateString("fr-FR", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </Text>
          </View>
          <View style={styles.amountBadge}>
            <Text style={styles.amountText}>
              + {Number(item.amount).toLocaleString()} GDE
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.receiptButton}
          onPress={() => generateReceiptPDF(item)}
        >
          <Ionicons name="receipt-outline" size={16} color="#4f46e5" />
          <Text style={styles.receiptButtonText}>Télécharger le reçu</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={payments}
        keyExtractor={(item, index) => `${item.id || item.credit_id}-${index}`}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          payments.length > 0 ? (
            <View style={styles.summaryCard}>
              <LinearGradient
                colors={["#4f46e5", "#7c3aed"]}
                style={styles.summaryGradient}
              >
                <Text style={styles.summaryLabel}>Total des paiements</Text>
                <Text style={styles.summaryAmount}>
                  {totalAmount.toLocaleString()} GDE
                </Text>
                <Text style={styles.summaryCount}>
                  {payments.length} paiement{payments.length > 1 ? "s" : ""}
                </Text>
              </LinearGradient>
            </View>
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadPayments();
            }}
            colors={["#4f46e5"]}
          />
        }
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cash-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>Aucun paiement enregistré</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  listContent: { padding: 16 },
  summaryCard: {
    borderRadius: 20,
    overflow: "hidden",
    marginBottom: 20,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  summaryGradient: {
    padding: 20,
    alignItems: "center",
  },
  summaryLabel: { color: "#e0e7ff", fontSize: 14, marginBottom: 4 },
  summaryAmount: { color: "#fff", fontSize: 28, fontWeight: "800" },
  summaryCount: { color: "#c7d2fe", fontSize: 12, marginTop: 4 },
  card: {
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardGradient: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  product: { fontSize: 16, fontWeight: "600", color: "#1e293b" },
  date: { fontSize: 13, color: "#64748b", marginTop: 2 },
  amountBadge: {
    backgroundColor: "#d1fae5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  amountText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#059669",
  },
  receiptButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 10,
    paddingVertical: 8,
    gap: 6,
  },
  receiptButtonText: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 13,
  },
  emptyContainer: { alignItems: "center", marginTop: 80 },
  emptyText: { marginTop: 12, color: "#94a3b8", fontSize: 16 },
});