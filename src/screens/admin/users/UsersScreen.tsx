import { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Alert,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  StatusBar,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { supabase } from "../../../services/supabase";
import { toggleUserStatus } from "../../../services/userService";
import { getUser } from "../../../store/authStore";

export default function UsersScreen({ navigation }: any) {
  const [users, setUsers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const loadUsers = async () => {
    const { data, error } = await supabase
      .from("users")
      .select("id, username, email, role, is_active, avatar_url")
      .order("role", { ascending: true });

    if (error) {
      Alert.alert("Erreur", "Impossible de charger les utilisateurs");
      return;
    }

    const order: Record<string, number> = { SUPER_ADMIN: 0, ADMIN: 1, CLIENT: 2 };
    const sorted = (data || []).sort((a: any, b: any) => {
      const roleA = order[a.role] ?? 3;
      const roleB = order[b.role] ?? 3;
      return roleA - roleB;
    });

    // ✅ Filtrer pour ne garder que SUPER_ADMIN et ADMIN
    const filtered = sorted.filter(
      (u: any) => u.role === "SUPER_ADMIN" || u.role === "ADMIN"
    );

    setUsers(filtered);
  };

  useFocusEffect(
    useCallback(() => {
      const loadCurrent = async () => {
        setLoading(true);
        const user = await getUser();
        setCurrentUser(user);
        if (user?.role !== "SUPER_ADMIN") {
          Alert.alert("Accès refusé", "Seul le Super Administrateur peut gérer les utilisateurs.");
          navigation.goBack();
          return;
        }
        await loadUsers();
        setLoading(false);
      };
      loadCurrent();
    }, [])
  );

  const handleToggle = async (user: any) => {
    if (user.role === "SUPER_ADMIN") {
      return Alert.alert("Interdit", "Impossible de modifier le Super Admin.");
    }

    const action = user.is_active ? "désactiver" : "activer";
    
    Alert.alert(
      "Confirmation",
      `Voulez-vous vraiment ${action} l'utilisateur ${user.username} ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: action === "désactiver" ? "Désactiver" : "Activer",
          style: action === "désactiver" ? "destructive" : "default",
          onPress: async () => {
            setToggling(user.id);
            try {
              await toggleUserStatus(user.id, !user.is_active);
              await loadUsers();
              Alert.alert("Succès", `L'utilisateur ${user.username} a été ${action === "désactiver" ? "désactivé" : "activé"}.`);
            } catch (error: any) {
              Alert.alert("Erreur", error.message);
            } finally {
              setToggling(null);
            }
          },
        },
      ]
    );
  };

  const renderItem = ({ item }: any) => {
    const isCurrentUser = currentUser?.id === item.id;
    const isTogglingThis = toggling === item.id;

    return (
      <View style={[styles.card, !item.is_active && styles.cardDisabled]}>
        <View style={styles.cardHeader}>
          {item.avatar_url ? (
            <Image source={{ uri: item.avatar_url }} style={styles.avatarImage} />
          ) : (
            <View style={styles.userIcon}>
              <Text style={styles.userInitial}>{item.username?.charAt(0).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.userInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.userName}>{item.username}</Text>
              {isCurrentUser && (
                <View style={styles.youBadge}>
                  <Text style={styles.youBadgeText}>Vous</Text>
                </View>
              )}
            </View>
            <Text style={styles.userEmail}>{item.email}</Text>
          </View>
          <View style={[
            styles.roleBadge, 
            item.role === "SUPER_ADMIN" ? styles.roleSuperAdmin : 
            item.role === "ADMIN" ? styles.roleAdmin : styles.roleClient
          ]}>
            <Text style={styles.roleText}>{item.role}</Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: item.is_active ? "#10B981" : "#EF4444" }]} />
          <Text style={[styles.statusText, { color: item.is_active ? "#10B981" : "#EF4444" }]}>
            {item.is_active ? "Actif - peut se connecter" : "Désactivé - connexion bloquée"}
          </Text>
        </View>

        {item.role !== "SUPER_ADMIN" && (
          <TouchableOpacity
            style={[
              styles.actionButton,
              !item.is_active ? styles.activateButton : styles.deactivateButton,
              isTogglingThis && { opacity: 0.6 }
            ]}
            onPress={() => handleToggle(item)}
            disabled={isTogglingThis}
          >
            {isTogglingThis ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons
                  name={item.is_active ? "close-circle-outline" : "checkmark-circle-outline"}
                  size={18}
                  color="#fff"
                />
                <Text style={styles.actionButtonText}>
                  {item.is_active ? "Désactiver" : "Activer"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A5F" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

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
          <Text style={styles.headerTitle}>Liste des Administrateurs</Text>
          <View style={{ width: 44 }} />
        </View>
      </LinearGradient>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => navigation.navigate("CreateUser")}
      >
        <LinearGradient
          colors={['#F59E0B', '#F97316']}
          style={styles.addButtonGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
        >
          <Ionicons name="add" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Ajouter administrateur</Text>
        </LinearGradient>
      </TouchableOpacity>

      <FlatList
        data={users}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
  center: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#F3F4F6" },

  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#1E3A5F",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#FFFFFF" },

  addButton: { 
    borderRadius: 16, 
    overflow: "hidden", 
    marginHorizontal: 16, 
    marginTop: 20, 
    marginBottom: 20, 
    shadowColor: "#F59E0B", 
    shadowOffset: { width: 0, height: 4 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 8, 
    elevation: 4 
  },
  addButtonGradient: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "center", 
    paddingVertical: 14, 
    gap: 8 
  },
  addButtonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "600" },

  card: { 
    backgroundColor: "#FFFFFF", 
    borderRadius: 16, 
    padding: 16, 
    marginBottom: 12, 
    marginHorizontal: 16, 
    shadowColor: "#000", 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 8, 
    elevation: 2, 
    borderWidth: 1, 
    borderColor: "#E5E7EB" 
  },
  cardDisabled: { backgroundColor: "#FEF2F2", borderColor: "#FECACA" },
  cardHeader: { flexDirection: "row", alignItems: "center", marginBottom: 12 },
  avatarImage: { width: 46, height: 46, borderRadius: 14, marginRight: 12 },
  userIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: "#EEF2F6", justifyContent: "center", alignItems: "center", marginRight: 12 },
  userInitial: { fontSize: 20, fontWeight: "700", color: "#1E3A5F" },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: "600", color: "#374151" },
  userEmail: { fontSize: 13, color: "#6B7280", marginTop: 2 },
  youBadge: { backgroundColor: "#F59E0B", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  youBadgeText: { color: "#FFFFFF", fontSize: 10, fontWeight: "700" },
  roleBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  roleSuperAdmin: { backgroundColor: "#F59E0B" },
  roleAdmin: { backgroundColor: "#3B82F6" },
  roleClient: { backgroundColor: "#10B981" },
  roleText: { color: "#FFFFFF", fontWeight: "600", fontSize: 11 },
  statusRow: { flexDirection: "row", alignItems: "center", marginBottom: 14 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 13, fontWeight: "500" },
  actionButton: { flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 10, borderRadius: 12, gap: 6 },
  deactivateButton: { backgroundColor: "#EF4444" },
  activateButton: { backgroundColor: "#10B981" },
  actionButtonText: { color: "#FFFFFF", fontWeight: "600", fontSize: 14 },
});