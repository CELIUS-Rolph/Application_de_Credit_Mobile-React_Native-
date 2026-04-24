// import { useEffect, useState, useCallback } from "react";
// import {
//   View,
//   Text,
//   ActivityIndicator,
//   TouchableOpacity,
//   StyleSheet,
//   ScrollView,
//   RefreshControl,
//   Dimensions,
//   Image,
// } from "react-native";
// import { useFocusEffect } from "@react-navigation/native";
// import { LinearGradient } from 'expo-linear-gradient';
// import { Ionicons } from "@expo/vector-icons";
// import { supabase } from "../../services/supabase";
// import { logout } from "../../store/authStore";

// const { width } = Dimensions.get('window');

// export default function ClientDashboard({ navigation }: any) {
//   const [profile, setProfile] = useState<any>(null);
//   const [stats, setStats] = useState({ totalCredits: 0, totalPaid: 0, remaining: 0 });
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   const loadDashboard = async () => {
//     try {
//       setLoading(true);

//       const { data: { user } } = await supabase.auth.getUser();
//       if (!user) return;

//       const { data: clientData } = await supabase
//         .from("clients")
//         .select("*")
//         .eq("user_id", user.id)
//         .single();

//       if (clientData) {
//         setProfile(clientData);

//         const { data: credits } = await supabase
//           .from("credits")
//           .select("id, total_amount")
//           .eq("client_id", clientData.id);

//         const totalCredits = credits?.reduce((sum, c) => sum + Number(c.total_amount), 0) || 0;

//         const { data: payments } = await supabase
//           .from("payments")
//           .select("amount")
//           .in("credit_id", credits?.map(c => c.id) || []);

//         const totalPaid = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

//         setStats({ totalCredits, totalPaid, remaining: totalCredits - totalPaid });
//       }
//     } catch (error) {
//       console.log("Erreur chargement dashboard client:", error);
//     } finally {
//       setLoading(false);
//       setRefreshing(false);
//     }
//   };

//   useFocusEffect(useCallback(() => { loadDashboard(); }, []));

//   const onRefresh = () => {
//     setRefreshing(true);
//     loadDashboard();
//   };

//   const handleLogout = async () => {
//     await supabase.auth.signOut();
//     await logout();
//   };

//   if (loading && !refreshing) {
//     return (
//       <View style={styles.center}>
//         <ActivityIndicator size="large" color="#4f46e5" />
//         <Text style={styles.loadingText}>Chargement...</Text>
//       </View>
//     );
//   }

//   return (
//     <View style={styles.root}>
//       <LinearGradient
//         colors={['#4f46e5', '#7c3aed', '#4338ca']}
//         start={{ x: 0, y: 0 }}
//         end={{ x: 1, y: 1 }}
//         style={styles.header}
//       >
//         <View style={styles.headerTop}>
//           <View style={{ flex: 1 }}>
//             <Text style={styles.greeting}>Bonjour,</Text>
//             <Text style={styles.headerTitle}>{profile?.fullname || "Client"}</Text>
//           </View>
//           <TouchableOpacity onPress={handleLogout}>
//             {profile?.avatar_url ? (
//               <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
//             ) : (
//               <Ionicons name="person-circle" size={48} color="#fff" />
//             )}
//           </TouchableOpacity>
//         </View>
//       </LinearGradient>

//       <ScrollView
//         style={styles.scrollView}
//         contentContainerStyle={styles.scrollContent}
//         refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4f46e5']} />}
//       >
//         <Text style={styles.sectionTitle}>💰 Mes finances</Text>
//         <View style={styles.cardsGrid}>
//           <StatCard icon="wallet-outline" label="Total crédits" value={stats.totalCredits} color="#3b82f6" bgColor="#eff6ff" />
//           <StatCard icon="checkmark-done-outline" label="Total payé" value={stats.totalPaid} color="#10b981" bgColor="#ecfdf5" />
//           <StatCard icon="time-outline" label="Reste à payer" value={stats.remaining} color="#f43f5e" bgColor="#fff1f2" />
//         </View>

//         <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate("ClientCredits")}>
//           <Ionicons name="card-outline" size={22} color="#4f46e5" />
//           <Text style={styles.menuButtonText}>Mes crédits</Text>
//           <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
//         </TouchableOpacity>

//         <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate("ClientPayments")}>
//           <Ionicons name="cash-outline" size={22} color="#4f46e5" />
//           <Text style={styles.menuButtonText}>Mes paiements</Text>
//           <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
//         </TouchableOpacity>

//         <TouchableOpacity style={styles.menuButton} onPress={() => navigation.navigate("ClientProfile")}>
//           <Ionicons name="person-outline" size={22} color="#4f46e5" />
//           <Text style={styles.menuButtonText}>Mon profil</Text>
//           <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
//         </TouchableOpacity>
//       </ScrollView>
//     </View>
//   );
// }

// const StatCard = ({ icon, label, value, color, bgColor }: any) => (
//   <View style={[styles.statCard, { backgroundColor: bgColor }]}>
//     <View style={[styles.iconCircle, { backgroundColor: color + '20' }]}>
//       <Ionicons name={icon} size={22} color={color} />
//     </View>
//     <Text style={styles.statLabel}>{label}</Text>
//     <Text style={styles.statValue}>{value?.toLocaleString() || 0} GDE</Text>
//   </View>
// );

// const styles = StyleSheet.create({
//   root: { flex: 1, backgroundColor: '#f8fafc' },
//   center: { flex: 1, justifyContent: "center", alignItems: "center" },
//   loadingText: { marginTop: 12, color: '#64748b' },
//   header: {
//     paddingTop: 50, paddingBottom: 30, paddingHorizontal: 20,
//     borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
//     shadowColor: '#4f46e5', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10,
//   },
//   headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
//   greeting: { color: '#e0e7ff', fontSize: 16 },
//   headerTitle: { color: '#fff', fontSize: 26, fontWeight: 'bold' },
//   avatarImage: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: '#fff' },
//   scrollView: { flex: 1, marginTop: -10 },
//   scrollContent: { paddingHorizontal: 20, paddingBottom: 30 },
//   sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1e293b', marginTop: 24, marginBottom: 16 },
//   cardsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
//   statCard: {
//     width: (width - 56) / 2, padding: 16, borderRadius: 20, marginBottom: 12,
//     borderWidth: 1, borderColor: '#f1f5f9',
//   },
//   iconCircle: { width: 44, height: 44, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
//   statLabel: { fontSize: 13, color: '#64748b', fontWeight: '500', marginBottom: 4 },
//   statValue: { fontSize: 22, fontWeight: '800', color: '#0f172a' },
//   menuButton: {
//     flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
//     borderRadius: 16, padding: 16, marginTop: 12,
//     shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
//   },
//   menuButtonText: { flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '600', color: '#1e293b' },
// });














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
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Header avec profil et bouton logout */}
      <LinearGradient
        colors={["#4f46e5", "#7c3aed", "#4338ca"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Bonjour,</Text>
            <Text style={styles.headerTitle}>
              {profile?.fullname || "Client"}
            </Text>
          </View>

          {/* Avatar avec badge de déconnexion */}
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
                colors={["#fff", "#e0e7ff"]}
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
            colors={["#4f46e5"]}
            tintColor="#4f46e5"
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
            color="#3b82f6"
            bgColor="#eff6ff"
          />
          <StatCard
            icon="checkmark-done-outline"
            label="Total payé"
            value={stats.totalPaid}
            color="#10b981"
            bgColor="#ecfdf5"
          />
          <StatCard
            icon="time-outline"
            label="Reste à payer"
            value={stats.remaining}
            color="#f43f5e"
            bgColor="#fff1f2"
          />
        </View>

        {/* Menu de navigation */}
        <Text style={styles.sectionTitle}>📋 Accès rapides</Text>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate("ClientCredits")}
        >
          <View style={styles.menuIcon}>
            <Ionicons name="card-outline" size={24} color="#4f46e5" />
          </View>
          <Text style={styles.menuButtonText}>Mes crédits</Text>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate("ClientPayments")}
        >
          <View style={styles.menuIcon}>
            <Ionicons name="cash-outline" size={24} color="#4f46e5" />
          </View>
          <Text style={styles.menuButtonText}>Mes paiements</Text>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.menuButton}
          onPress={() => navigation.navigate("ClientProfile")}
        >
          <View style={styles.menuIcon}>
            <Ionicons name="person-outline" size={24} color="#4f46e5" />
          </View>
          <Text style={styles.menuButtonText}>Mon profil</Text>
          <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// Composant StatCard amélioré
const StatCard = ({ icon, label, value, color, bgColor }: any) => (
  <View style={[styles.statCard, { backgroundColor: bgColor }]}>
    <View style={[styles.iconCircle, { backgroundColor: color + "20" }]}>
      <Ionicons name={icon} size={24} color={color} />
    </View>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={styles.statValue}>
      {value?.toLocaleString() || 0} <Text style={styles.statUnit}>GDE</Text>
    </Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f8fafc" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, color: "#64748b", fontSize: 14 },

  // Header
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#4f46e5",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 10,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  greeting: { color: "#e0e7ff", fontSize: 16 },
  headerTitle: { color: "#fff", fontSize: 26, fontWeight: "bold" },

  // Avatar et logout
  avatarContainer: {
    position: "relative",
  },
  avatarImage: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#fff",
  },
  avatarFallback: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  avatarFallbackText: {
    fontSize: 24,
    fontWeight: "700",
    color: "#4f46e5",
  },
  logoutBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#ef4444",
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },

  // Contenu scrollable
  scrollView: { flex: 1, marginTop: -10 },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 30 },

  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1e293b",
    marginTop: 24,
    marginBottom: 16,
  },

  // Cartes statistiques
  cardsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: (width - 56) / 2,
    padding: 18,
    borderRadius: 20,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#f1f5f9",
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
    color: "#64748b",
    fontWeight: "500",
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0f172a",
  },
  statUnit: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
  },

  // Boutons de menu
  menuButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    marginTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  menuButtonText: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#1e293b",
  },
});