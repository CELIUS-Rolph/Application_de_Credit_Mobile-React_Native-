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
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../services/supabase";
import { logout, getUser } from "../../store/authStore";

const { width } = Dimensions.get('window');

export default function DashboardAdmin({ navigation }: any) {
  const [stats, setStats] = useState<any>({
    totalCredits: 0,
    totalPaid: 0,
    remaining: 0,
    activeCredits: 0,
    count: 0
  });
  const [usersCount, setUsersCount] = useState(0);
  const [clientsCount, setClientsCount] = useState(0);
  const [topClients, setTopClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  const [userProfile, setUserProfile] = useState({
    username: "Administrateur",
    avatarUrl: null as string | null,
    role: "",
  });

  const loadUserProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("users")
        .select("username, avatar_url, role")
        .eq("id", user.id)
        .single();

      if (data) {
        setUserProfile({
          username: data.username || "Administrateur",
          avatarUrl: data.avatar_url || null,
          role: data.role || "",
        });
      }
    } catch (error) {
      // Silencieux
    }
  };

  const loadDashboard = async () => {
    try {
      setLoading(true);
      await loadUserProfile();

      const { data: credits, error: creditsError } = await supabase
        .from("credits")
        .select(`id, total_amount, client_id, status, is_active, clients(fullname)`);
      if (creditsError) throw creditsError;

      const { data: payments, error: paymentsError } = await supabase
        .from("payments")
        .select(`id, amount, credit_id, created_at, credits(client_id, clients(fullname))`);
      if (paymentsError) throw paymentsError;

      const totalCredits = credits?.reduce((sum, c) => sum + Number(c.total_amount || 0), 0) || 0;
      const totalPaid = payments?.reduce((sum, p) => sum + Number(p.amount || 0), 0) || 0;
      const remaining = totalCredits - totalPaid;
      const activeCredits = credits?.filter(c => c.status === 'active' || c.is_active === true).length || 0;

      setStats({
        totalCredits,
        totalPaid,
        remaining: remaining > 0 ? remaining : 0,
        activeCredits,
        count: credits?.length || 0
      });

      const { count: users } = await supabase
        .from("users")
        .select("*", { count: "exact", head: true });
      const { count: clients } = await supabase
        .from("clients")
        .select("*", { count: "exact", head: true });

      setUsersCount(users || 0);
      setClientsCount(clients || 0);

      const clientPayments: Record<string, any> = {};
      payments?.forEach((payment: any) => {
        const clientId = payment.credits?.client_id;
        if (!clientId) return;
        const clientName = payment.credits?.clients?.fullname || "Client inconnu";
        const amount = Number(payment.amount || 0);
        if (!clientPayments[clientId]) {
          clientPayments[clientId] = { client_id: clientId, fullname: clientName, totalPaid: 0 };
        }
        clientPayments[clientId].totalPaid += amount;
      });

      credits?.forEach((credit: any) => {
        const clientId = credit.client_id;
        if (!clientId) return;
        if (!clientPayments[clientId]) {
          clientPayments[clientId] = {
            client_id: clientId,
            fullname: credit.clients?.fullname || "Client inconnu",
            totalPaid: 0,
          };
        }
      });

      const sorted = Object.values(clientPayments)
        .sort((a: any, b: any) => b.totalPaid - a.totalPaid)
        .slice(0, 5);
      setTopClients(sorted);

    } catch (error: any) {
      console.log("Dashboard error:", error.message);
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

  useEffect(() => {
    const channel = supabase
      .channel("dashboard-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "credits" }, loadDashboard)
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, loadDashboard)
      .on("postgres_changes", { event: "*", schema: "public", table: "clients" }, loadDashboard)
      .on("postgres_changes", { event: "*", schema: "public", table: "users" }, loadDashboard)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboard();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    await logout();
  };

  const progress = stats.totalCredits > 0 ? (stats.totalPaid / stats.totalCredits) * 100 : 0;

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Chargement du tableau de bord...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Header avec dégradé principal 135deg */}
      <LinearGradient
        colors={['#1E3A5F', '#3B82F6']}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Bonjour,</Text>
            <Text style={styles.headerTitle}>{userProfile.username}</Text>
          </View>
          
          <TouchableOpacity style={styles.avatarContainer} onPress={handleLogout}>
            {userProfile.avatarUrl ? (
              <Image source={{ uri: userProfile.avatarUrl }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person-circle" size={48} color="#fff" />
            )}
            <View style={styles.logoutBadge}>
              <Ionicons name="log-out-outline" size={14} color="#fff" />
            </View>
          </TouchableOpacity>
        </View>

        {/* Indicateur global de progression */}
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Progression globale</Text>
            <Text style={styles.progressPercent}>{progress.toFixed(1)}%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
          </View>
          <View style={styles.progressDetails}>
            <Text style={styles.progressDetailText}>
              Encaissé : {stats.totalPaid.toLocaleString()} Gdes
            </Text>
            <Text style={styles.progressDetailText}>
              Total : {stats.totalCredits.toLocaleString()} Gdes
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#F59E0B']}
            tintColor="#F59E0B"
          />
        }
      >
        {/* Section statistiques */}
        <Text style={styles.sectionTitle}>📊 Aperçu financier</Text>
        <View style={styles.cardsGrid}>
          <StatCard icon="wallet-outline" label="Crédits totaux" value={stats.totalCredits} color="#1E3A5F" bgColor="#EEF2F6" />
          <StatCard icon="checkmark-done-outline" label="Total encaissé" value={stats.totalPaid} color="#10B981" bgColor="#ECFDF5" />
          <StatCard icon="time-outline" label="Reste à payer" value={stats.remaining} color="#EF4444" bgColor="#FEF2F2" />
          <StatCard icon="pulse-outline" label="Crédits actifs" value={stats.activeCredits} color="#FBBF24" bgColor="#FEFCE8" />
          <StatCard icon="repeat-outline" label="Transactions" value={stats.count} color="#3B82F6" bgColor="#EFF6FF" />
          <StatCard icon="people-outline" label="Utilisateurs" value={usersCount} color="#1E3A5F" bgColor="#EEF2F6" />
          <StatCard icon="person-outline" label="Clients" value={clientsCount} color="#F59E0B" bgColor="#FFF7ED" />
        </View>

        {/* Section Top Clients */}
        <View style={styles.rankingHeader}>
          <Text style={styles.sectionTitle}>🏆 Top 5 des clients</Text>
          <TouchableOpacity onPress={() => navigation.navigate("Clients")}>
            <Text style={styles.seeAll}>Voir tout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.rankingContainer}>
          {topClients.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="trophy-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyText}>Aucun client avec des crédits</Text>
            </View>
          ) : (
            topClients.map((c: any, i: number) => {
              const medals = ["🥇", "🥈", "🥉"];
              const bgColors = ["#FEF3C7", "#F1F5F9", "#FCE7F3", "#FFFFFF", "#FFFFFF"];

              return (
                <View key={`${c.client_id}-${i}`} style={[styles.rankItem, { backgroundColor: bgColors[i] }]}>
                  <View style={styles.rankLeft}>
                    <View style={[styles.rankBadge, i < 3 && styles.topRankBadge]}>
                      <Text style={styles.rankNumber}>
                        {i < 3 ? medals[i] : `#${i + 1}`}
                      </Text>
                    </View>
                    <View style={styles.clientInfo}>
                      <Text style={styles.clientName}>{c.fullname}</Text>
                      <Text style={styles.clientSub}>Total des paiements</Text>
                    </View>
                  </View>
                  <View style={styles.rankRight}>
                    <Text style={styles.rankAmount}>{c.totalPaid.toLocaleString()} Gdes</Text>
                    <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
                  </View>
                </View>
              );
            })
          )}
        </View>

        <View style={{ height: 80 }} />
      </ScrollView>

      {/* Barre de navigation inférieure */}
      <View style={styles.bottomNav}>
        {userProfile.role === "SUPER_ADMIN" && (
          <NavItem icon="people-outline" label="Utilisateurs" onPress={() => navigation.navigate("Users")} />
        )}
        <NavItem icon="person-outline" label="Clients" onPress={() => navigation.navigate("Clients")} />
        <NavItem icon="card-outline" label="Crédits" onPress={() => navigation.navigate("Credits")} isPrimary />
        <NavItem icon="cash-outline" label="Paiements" onPress={() => navigation.navigate("Payments")} />
        <NavItem icon="settings-outline" label="Menu" onPress={() => navigation.navigate("Profile")} />
      </View>
    </View>
  );
}

// StatCard avec palette mise à jour
const StatCard = ({ icon, label, value, color, bgColor }: any) => (
  <View style={[styles.statCard, { backgroundColor: bgColor }]}>
    <View style={[styles.iconCircle, { backgroundColor: color + '20' }]}>
      <Ionicons name={icon} size={22} color={color} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>{value?.toLocaleString() || 0}</Text>
  </View>
);

// NavItem avec accent orange pour le bouton central
const NavItem = ({ icon, label, onPress, isPrimary }: any) => (
  <TouchableOpacity style={styles.navItem} onPress={onPress}>
    {isPrimary ? (
      <LinearGradient
        colors={['#F59E0B', '#F97316']}
        style={styles.primaryNavButton}
      >
        <Ionicons name={icon} size={24} color="#fff" />
      </LinearGradient>
    ) : (
      <Ionicons name={icon} size={22} color="#64748B" />
    )}
    <Text style={[styles.navText, isPrimary && styles.navTextPrimary]}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F3F4F6' },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: '#F3F4F6' },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 14 },

  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: '#1E3A5F',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  greeting: { color: '#E0E7FF', fontSize: 16, fontWeight: '500' },
  headerTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: 'bold', letterSpacing: -0.5 },

  avatarContainer: { position: 'relative' },
  avatarImage: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: '#FFFFFF' },
  logoutBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#EF4444',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },

  progressContainer: { marginTop: 8 },
  progressHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  progressLabel: { color: '#E0E7FF', fontSize: 13 },
  progressPercent: { color: '#FFFFFF', fontSize: 16, fontWeight: 'bold' },
  progressBarBg: { height: 8, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 20 },
  progressBarFill: { height: 8, backgroundColor: '#F59E0B', borderRadius: 20 },
  progressDetails: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
  progressDetailText: { color: '#E0E7FF', fontSize: 12 },

  scrollView: { flex: 1, marginTop: -10 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 20 },

  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#374151', marginBottom: 16, marginTop: 24 },

  cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: {
    width: (width - 56) / 2,
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  statLabel: { fontSize: 13, color: '#6B7280', fontWeight: '500', marginBottom: 4 },
  statValue: { fontSize: 22, fontWeight: '800', color: '#374151' },

  rankingHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 16 },
  seeAll: { color: '#F59E0B', fontWeight: '600', fontSize: 14 },
  rankingContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  rankItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 2,
  },
  rankLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rankBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  topRankBadge: { backgroundColor: '#FFF7ED' },
  rankNumber: { fontSize: 16, fontWeight: '700', color: '#334155' },
  clientInfo: { flex: 1 },
  clientName: { fontSize: 16, fontWeight: '600', color: '#374151', marginBottom: 2 },
  clientSub: { fontSize: 12, color: '#6B7280' },
  rankRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rankAmount: { fontSize: 16, fontWeight: '700', color: '#374151' },

  emptyState: { padding: 40, alignItems: 'center' },
  emptyText: { marginTop: 12, color: '#9CA3AF', fontSize: 15 },

  bottomNav: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  navItem: { alignItems: 'center', justifyContent: 'center', padding: 8, flex: 1 },
  navText: { fontSize: 11, marginTop: 4, color: '#64748B', fontWeight: '500' },
  navTextPrimary: { color: '#F59E0B', fontWeight: '600' },
  primaryNavButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -20,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
});