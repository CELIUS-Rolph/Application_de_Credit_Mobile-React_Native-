import { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Dimensions,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../services/supabase";
import { logout } from "../../store/authStore";

const { width } = Dimensions.get("window");

export default function ClientDashboard({ navigation }: any) {
  const [profile, setProfile] = useState<any>(null);
  const [stats, setStats] = useState({
    totalCredits: 0,
    totalPaid: 0,
    remaining: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: clientData } = await supabase
        .from("clients")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (clientData) {
        setProfile(clientData);

        const { data: credits } = await supabase
          .from("credits")
          .select("id, total_amount")
          .eq("client_id", clientData.id);

        const totalCredits =
          credits?.reduce((sum, c) => sum + Number(c.total_amount), 0) || 0;

        const { data: payments } = await supabase
          .from("payments")
          .select("amount")
          .in(
            "credit_id",
            credits?.map((c) => c.id) || []
          );

        const totalPaid =
          payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

        setStats({
          totalCredits,
          totalPaid,
          remaining: totalCredits - totalPaid,
        });
      }
    } catch (error) {
      console.log("Erreur chargement dashboard client:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    await logout();
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Header avec dégradé principal */}
      <LinearGradient
        colors={["#1E3A5F", "#3B82F6"]}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Bonjour,</Text>
            <Text style={styles.headerTitle}>
              {profile?.fullname || "Client"}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.avatarContainer}
            onPress={handleLogout}
          >
            {profile?.avatar_url ? (
              <Image
                source={{ uri: profile.avatar_url }}
                style={styles.avatarImage}
              />
            ) : (
              <LinearGradient
                colors={["#F59E0B", "#F97316"]}
                style={styles.avatarFallback}
              >
                <Text style={styles.avatarFallbackText}>
                  {profile?.fullname?.charAt(0).toUpperCase() || "C"}
                </Text>
              </LinearGradient>
            )}
            <View style={styles.logoutBadge}>
              <Ionicons name="log-out-outline" size={14} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#F59E0B"]}
            tintColor="#F59E0B"
          />
        }
      >
        {/* Section finances */}
        <Text style={styles.sectionTitle}>💰 Mes finances</Text>
        <View style={styles.cardsGrid}>
          <StatCard
            icon="wallet-outline"
            label="Total crédits"
            value={stats.totalCredits}
            color="#1E3A5F"
            bgColor="#EEF2F6"
          />
          <StatCard
            icon="checkmark-done-outline"
            label="Total payé"
            value={stats.totalPaid}
            color="#10B981"
            bgColor="#ECFDF5"
          />
          <StatCard
            icon="time-outline"
            label="Reste à payer"
            value={stats.remaining}
            color="#EF4444"
            bgColor="#FEF2F2"
          />
        </View>

        {/* Menu de navigation */}
        <Text style={styles.sectionTitle}>📋 Accès rapides</Text>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate("ClientCredits")}
        >
          <View style={styles.menuIcon}>
            <Ionicons name="card-outline" size={24} color="#F59E0B" />
          </View>
          <Text style={styles.menuButtonText}>Mes crédits</Text>
          <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate("ClientPayments")}
        >
          <View style={styles.menuIcon}>
            <Ionicons name="cash-outline" size={24} color="#F59E0B" />
          </View>
          <Text style={styles.menuButtonText}>Mes paiements</Text>
          <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate("ClientProfile")}
        >
          <View style={styles.menuIcon}>
            <Ionicons name="person-outline" size={24} color="#F59E0B" />
          </View>
          <Text style={styles.menuButtonText}>Mon profil</Text>
          <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const StatCard = ({ icon, label, value, color, bgColor }: any) => (
  <View style={[styles.statCard, { backgroundColor: bgColor }]}>
    <View style={[styles.iconCircle, { backgroundColor: color + "20" }]}>
      <Ionicons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>
      {value?.toLocaleString() || 0} <Text style={styles.statUnit}>Gdes</Text>
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#F3F4F6" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, color: "#6B7280", fontSize: 14 },

  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#1E3A5F",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: { color: "#E0E7FF", fontSize: 16 },
  headerTitle: { color: "#FFFFFF", fontSize: 26, fontWeight: "bold" },

  avatarContainer: {
    position: "relative",
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  avatarFallback: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  avatarFallbackText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#FFFFFF",
  },
  logoutBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#EF4444",
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },

  scrollView: { flex: 1, marginTop: -10 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 30 },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#374151",
    marginTop: 24,
    marginBottom: 16,
  },

  cardsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: (width - 56) / 2,
    padding: 18,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  statLabel: {
    fontSize: 13,
    color: "#6B7280",
    fontWeight: "500",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#374151",
  },
  statUnit: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6B7280",
  },

  menuButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFF7ED",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  menuButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#374151",
  },
});