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
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase } from "../../services/supabase";

const { width } = Dimensions.get("window");

export default function ClientPaymentsScreen() {
  const navigation = useNavigation();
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
            body { font-family: Arial, sans-serif; padding: 30px; background: #F3F4F6; }
            .header { background: linear-gradient(135deg, #1E3A5F, #3B82F6); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .section-title { color: #374151; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #E5E7EB; padding-bottom: 10px; }
            .info-row { display: flex; margin-bottom: 12px; }
            .info-label { width: 150px; color: #6B7280; font-weight: 500; }
            .info-value { color: #374151; font-weight: 600; flex: 1; }
            .amount-box { background: #ECFDF5; border: 2px solid #10B981; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px; }
            .amount { font-size: 36px; font-weight: bold; color: #10B981; }
            .amount-label { color: #6B7280; font-size: 14px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 40px; color: #9CA3AF; font-size: 12px; }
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
              <div class="amount">${Number(payment.amount).toLocaleString()} Gdes</div>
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
        <ActivityIndicator size="large" color="#1E3A5F" />
      </View>
    );
  }

  const renderItem = ({ item }: any) => (
    <View style={styles.card}>
      <LinearGradient
        colors={["#FFFFFF", "#F9FAFB"]}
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
              + {Number(item.amount).toLocaleString()} Gdes
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.receiptButton}
          onPress={() => generateReceiptPDF(item)}
        >
          <Ionicons name="receipt-outline" size={16} color="#F59E0B" />
          <Text style={styles.receiptButtonText}>Télécharger le reçu</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header professionnel */}
      <LinearGradient
        colors={['#1E3A5F', '#3B82F6']}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Mes paiements</Text>
            <Text style={styles.headerSubtitle}>
              {payments.length} paiement{payments.length > 1 ? 's' : ''} · Total : {totalAmount.toLocaleString()} Gdes
            </Text>
          </View>
        </View>
        {/* Statistiques rapides */}
        <View style={styles.quickStats}>
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{payments.length}</Text>
            <Text style={styles.quickStatLabel}>Paiements</Text>
          </View>
          <View style={styles.quickStatDivider} />
          <View style={styles.quickStat}>
            <Text style={styles.quickStatValue}>{totalAmount.toLocaleString()} Gdes</Text>
            <Text style={styles.quickStatLabel}>Total payé</Text>
          </View>
        </View>
      </LinearGradient>

      <FlatList
        data={payments}
        keyExtractor={(item, index) => `${item.id || item.credit_id}-${index}`}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadPayments();
            }}
            colors={["#F59E0B"]}
            tintColor="#F59E0B"
          />
        }
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cash-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyText}>Aucun paiement enregistré</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#1E3A5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 10,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E0E7FF',
    marginTop: 2,
  },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 16,
    padding: 16,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#E0E7FF',
  },
  quickStatDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  listContent: { padding: 16, paddingTop: 8 },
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
    borderColor: "#E5E7EB",
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 14,
  },
  product: { fontSize: 16, fontWeight: "600", color: "#374151" },
  date: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  amountBadge: {
    backgroundColor: "#D1FAE5",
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
    backgroundColor: "#FFF7ED",
    borderRadius: 10,
    paddingVertical: 8,
    gap: 6,
    borderWidth: 1,
    borderColor: "#FED7AA",
  },
  receiptButtonText: {
    color: "#F59E0B",
    fontWeight: "600",
    fontSize: 13,
  },
  emptyContainer: { alignItems: "center", marginTop: 80 },
  emptyText: { marginTop: 12, color: "#9CA3AF", fontSize: 16 },
});