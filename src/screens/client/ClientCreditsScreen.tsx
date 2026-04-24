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

export default function ClientCreditsScreen() {
  const [credits, setCredits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadCredits = async () => {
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

      const { data: creditsData } = await supabase
        .from("credits")
        .select("*, payments(amount)")
        .eq("client_id", client.id)
        .order("created_at", { ascending: false });

      const enriched = (creditsData || []).map((credit) => {
        const totalPaid = (credit.payments || []).reduce(
          (sum: number, p: any) => sum + Number(p.amount),
          0
        );
        return {
          ...credit,
          totalPaid,
          remaining: Number(credit.total_amount) - totalPaid,
        };
      });

      setCredits(enriched);
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadCredits();
    }, [])
  );

  // Génération de la fiche PDF pour un crédit
  const generateCreditPDF = async (credit: any) => {
    try {
      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; background: #f8fafc; }
            .header { background: linear-gradient(135deg, #4f46e5, #7c3aed); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .section-title { color: #1e293b; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
            .info-row { display: flex; margin-bottom: 12px; }
            .info-label { width: 150px; color: #64748b; font-weight: 500; }
            .info-value { color: #1e293b; font-weight: 600; flex: 1; }
            .total-box { background: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px; }
            .total-amount { font-size: 36px; font-weight: bold; color: #10b981; }
            .total-label { color: #64748b; font-size: 14px; margin-top: 5px; }
            .footer { text-align: center; margin-top: 40px; color: #94a3b8; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🏗️ ROLPH APP DE CREDIT</h1>
            <p>Fiche de crédit</p>
          </div>
          
          <div class="card">
            <div class="section-title">📌 Détails</div>
            <div class="info-row">
              <span class="info-label">Produit</span>
              <span class="info-value">${credit.product || "Non spécifié"}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Quantité</span>
              <span class="info-value">${credit.quantity || 0}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Prix unitaire</span>
              <span class="info-value">${Number(credit.unit_price || 0).toLocaleString()} GDE</span>
            </div>
            <div class="info-row">
              <span class="info-label">Date</span>
              <span class="info-value">${new Date(credit.created_at).toLocaleDateString("fr-FR")}</span>
            </div>
          </div>

          <div class="card">
            <div class="section-title">💰 Récapitulatif</div>
            <div class="info-row">
              <span class="info-label">Total crédit</span>
              <span class="info-value">${Number(credit.total_amount).toLocaleString()} GDE</span>
            </div>
            <div class="info-row">
              <span class="info-label">Déjà payé</span>
              <span class="info-value" style="color: #10b981;">${Number(credit.totalPaid).toLocaleString()} GDE</span>
            </div>
            <div class="info-row">
              <span class="info-label">Reste à payer</span>
              <span class="info-value" style="color: ${credit.remaining > 0 ? '#ef4444' : '#10b981'};">${Number(credit.remaining).toLocaleString()} GDE</span>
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

  const renderItem = ({ item }: any) => {
    const progress = item.total_amount > 0 ? (item.totalPaid / item.total_amount) * 100 : 0;
    const isPaid = item.remaining === 0;

    return (
      <View style={styles.card}>
        <LinearGradient
          colors={["#ffffff", "#f8fafc"]}
          style={styles.cardGradient}
        >
          {/* En-tête avec produit et statut */}
          <View style={styles.cardHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.product}>{item.product}</Text>
              <Text style={styles.quantity}>
                {item.quantity} x {Number(item.unit_price).toLocaleString()} GDE
              </Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: isPaid ? "#d1fae5" : "#fef3c7" }]}>
              <Ionicons
                name={isPaid ? "checkmark-circle" : "time-outline"}
                size={14}
                color={isPaid ? "#059669" : "#d97706"}
              />
              <Text style={[styles.statusText, { color: isPaid ? "#059669" : "#d97706" }]}>
                {isPaid ? "Payé" : "En cours"}
              </Text>
            </View>
          </View>

          {/* Montants */}
          <View style={styles.amountsRow}>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Total</Text>
              <Text style={styles.amountValue}>
                {Number(item.total_amount).toLocaleString()}
              </Text>
            </View>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Payé</Text>
              <Text style={[styles.amountValue, { color: "#10b981" }]}>
                {Number(item.totalPaid).toLocaleString()}
              </Text>
            </View>
            <View style={styles.amountBox}>
              <Text style={styles.amountLabel}>Reste</Text>
              <Text style={[styles.amountValue, { color: item.remaining > 0 ? "#ef4444" : "#10b981" }]}>
                {Number(item.remaining).toLocaleString()}
              </Text>
            </View>
          </View>

          {/* Barre de progression */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${progress}%` }]} />
            </View>
            <Text style={styles.progressText}>{Math.round(progress)}% remboursé</Text>
          </View>

          {/* Bouton PDF */}
          <TouchableOpacity
            style={styles.pdfButton}
            onPress={() => generateCreditPDF(item)}
          >
            <Ionicons name="document-text-outline" size={18} color="#4f46e5" />
            <Text style={styles.pdfButtonText}>Télécharger la fiche</Text>
          </TouchableOpacity>
        </LinearGradient>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={credits}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadCredits();
            }}
            colors={["#4f46e5"]}
          />
        }
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="document-outline" size={48} color="#cbd5e1" />
            <Text style={styles.emptyText}>Aucun crédit enregistré</Text>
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
  card: {
    borderRadius: 20,
    marginBottom: 16,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  cardGradient: {
    padding: 18,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  product: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
    marginBottom: 4,
  },
  quantity: {
    fontSize: 13,
    color: "#64748b",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
  },
  amountsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 16,
    backgroundColor: "#f9fafb",
    borderRadius: 14,
    padding: 12,
  },
  amountBox: {
    alignItems: "center",
    flex: 1,
  },
  amountLabel: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
  },
  progressContainer: {
    marginBottom: 16,
  },
  progressBar: {
    height: 8,
    backgroundColor: "#e2e8f0",
    borderRadius: 10,
    overflow: "hidden",
    marginBottom: 6,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#4f46e5",
    borderRadius: 10,
  },
  progressText: {
    fontSize: 12,
    color: "#64748b",
    textAlign: "right",
  },
  pdfButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eff6ff",
    borderRadius: 12,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: "#dbeafe",
  },
  pdfButtonText: {
    color: "#4f46e5",
    fontWeight: "600",
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: "center",
    marginTop: 80,
  },
  emptyText: {
    marginTop: 12,
    color: "#94a3b8",
    fontSize: 16,
  },
});