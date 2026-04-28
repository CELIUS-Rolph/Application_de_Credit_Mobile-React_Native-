import { useState, useEffect, useRef } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  Text,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
  ScrollView,
  StatusBar,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { createUser } from "../../../services/userService";
import { getUser } from "../../../store/authStore";

export default function CreateUserScreen({ navigation }: any) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("CreditAppAdmin2026");
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    const loadCurrentUser = async () => {
      const user = await getUser();
      setCurrentUser(user);
      if (user?.role !== "SUPER_ADMIN") {
        Alert.alert("Accès refusé", "Seul le Super Administrateur peut créer un administrateur.");
        navigation.goBack();
      }
    };
    loadCurrentUser();

    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleCreate = async () => {
    if (!username || !email || !password) {
      return Alert.alert("Erreur", "Tous les champs sont obligatoires");
    }

    if (password.length < 8) {
      return Alert.alert("Erreur", "Mot de passe min 8 caractères");
    }

    try {
      setLoading(true);
      const me = await getUser();
      if (me?.role !== "SUPER_ADMIN") {
        setLoading(false);
        return Alert.alert("Interdit", "Action non autorisée");
      }

      await createUser(username, email, password, "ADMIN");

      Alert.alert("Succès", "Administrateur créé avec succès");
      navigation.goBack();
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" />

      {/* Header avec dégradé principal */}
      <LinearGradient
        colors={['#1E3A5F', '#3B82F6']}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Nouvel administrateur</Text>
          <View style={{ width: 44 }} />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          }}
        >
          {/* Carte formulaire */}
          <View style={styles.formCard}>
            <InputGroup icon="person-outline" label="Nom d'utilisateur">
              <TextInput
                placeholder="Ex: Celius_Rolph"
                placeholderTextColor="#94A3B8"
                style={styles.input}
                value={username}
                onChangeText={setUsername}
              />
            </InputGroup>

            <InputGroup icon="mail-outline" label="Adresse email">
              <TextInput
                placeholder="celiusrolph@gmail.com"
                placeholderTextColor="#94A3B8"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </InputGroup>

            <InputGroup icon="lock-closed-outline" label="Mot de passe">
              <TextInput
                placeholder="8 caractères minimum"
                placeholderTextColor="#94A3B8"
                style={[styles.input, styles.inputDisabled]}
                value={password}
                onChangeText={setPassword}
                editable={false}
                secureTextEntry
              />
            </InputGroup>

            <View style={styles.infoBox}>
              <Ionicons name="information-circle-outline" size={18} color="#3B82F6" />
              <Text style={styles.infoText}>
                Le mot de passe par défaut est <Text style={styles.infoBold}>CreditAppAdmin2026</Text>. L'administrateur pourra le modifier plus tard.
              </Text>
            </View>
          </View>

          {/* Bouton de création avec dégradé succès */}
          <TouchableOpacity
            style={[styles.createButton, loading && styles.createButtonDisabled]}
            onPress={handleCreate}
            disabled={loading}
          >
            <LinearGradient
              colors={loading ? ["#94A3B8", "#64748B"] : ["#10B981", "#34D399"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.createButtonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="shield-checkmark" size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Créer l'administrateur</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Composant InputGroup réutilisable (inchangé)
const InputGroup = ({ icon, label, children }: any) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={styles.inputWrapper}>
      <Ionicons name={icon} size={20} color="#64748B" style={{ marginRight: 12 }} />
      {children}
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F3F4F6" },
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
  content: { flex: 1 },
  scrollContent: { padding: 20, paddingBottom: 40 },
  formCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  inputGroup: { marginBottom: 20 },
  inputLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F3F4F6",
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: "#E5E7EB",
    paddingHorizontal: 16,
    height: 52,
  },
  input: { flex: 1, fontSize: 16, color: "#374151" },
  inputDisabled: { color: "#6B7280" },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    borderRadius: 12,
    padding: 12,
    marginTop: -8,
    marginBottom: 8,
    gap: 8,
  },
  infoText: { color: "#3B82F6", fontSize: 13, fontWeight: "500", flex: 1 },
  infoBold: { fontWeight: "700" },
  createButton: {
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  createButtonDisabled: { shadowOpacity: 0.1 },
  createButtonGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 8,
  },
  createButtonText: { color: "#FFFFFF", fontSize: 18, fontWeight: "700" },
});