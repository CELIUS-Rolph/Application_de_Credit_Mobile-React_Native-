import { useState, useEffect, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, Alert, StyleSheet,
  ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform, Animated, StatusBar, Image
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "../../services/supabase";

export default function ClientProfileScreen({ navigation }: any) {
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [newAvatarUri, setNewAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    loadProfile();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  const loadProfile = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: client } = await supabase.from("clients").select("*").eq("user_id", user.id).single();
      if (client) {
        setFullname(client.fullname || "");
        setEmail(client.email || "");
        setPhone(client.phone || "");
        setAddress(client.address || "");
        setAvatarUrl(client.avatar_url || null);
      }
    } catch (error) {
      Alert.alert("Erreur", "Impossible de charger le profil");
    } finally {
      setLoading(false);
    }
  };

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") { Alert.alert("Permission refusée"); return; }
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: 'images', allowsEditing: true, aspect: [1,1], quality: 0.8 });
    if (!result.canceled) setNewAvatarUri(result.assets[0].uri);
  };

  const uploadAvatar = async (clientId: string): Promise<string | null> => {
    if (!newAvatarUri) return null;

    try {
      const response = await fetch(newAvatarUri);
      const arrayBuffer = await response.arrayBuffer();
      const ext = newAvatarUri.split('.').pop() || 'jpg';
      const filePath = `clients/${clientId}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, arrayBuffer, {
          contentType: `image/${ext}`,
          upsert: true,
        });

      if (uploadError) {
        console.error("Upload error:", uploadError);
        throw new Error(uploadError.message);
      }

      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(filePath);
      return publicUrl;
    } catch (error: any) {
      console.error("Erreur upload avatar:", error);
      Alert.alert("Erreur d'upload", error.message);
      return null;
    }
  };

  const handleSave = async () => {
    if (!fullname || !email) return Alert.alert("Validation", "Nom et email requis");
    if (newPassword && newPassword !== confirmPassword) return Alert.alert("Validation", "Les mots de passe ne correspondent pas");

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non connecté");
      const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
      if (!client) throw new Error("Client introuvable");

      // Upload photo si nouvelle
      let finalAvatarUrl = avatarUrl;
      if (newAvatarUri) {
        const uploaded = await uploadAvatar(client.id);
        if (uploaded) {
          finalAvatarUrl = uploaded;
        } else {
          // L'upload a échoué, on arrête la sauvegarde
          setSaving(false);
          return;
        }
      }

      // Mise à jour du client
      const { error: clientError } = await supabase
        .from("clients")
        .update({ fullname, email, phone, address, avatar_url: finalAvatarUrl })
        .eq("id", client.id);

      if (clientError) {
        console.error("Update client error:", clientError);
        throw new Error(clientError.message);
      }

      // Vérification email / mot de passe
      if (email !== user.email) {
        const { error: authError } = await supabase.auth.updateUser({ email });
        if (authError) throw authError;
      }
      if (newPassword) {
        const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword });
        if (passwordError) throw passwordError;
        setNewPassword("");
        setConfirmPassword("");
      }

      // ✅ Mise à jour réussie → on met à jour l'URL affichée et on vire l'aperçu local
      setAvatarUrl(finalAvatarUrl);
      setNewAvatarUri(null); // Important pour forcer l'affichage de l'image uploadée

      Alert.alert("✅ Profil mis à jour");
      loadProfile(); // Recharge au cas où
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#4f46e5" /></View>;
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <StatusBar barStyle="light-content" />
      <LinearGradient colors={['#4f46e5', '#7c3aed']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => navigation.goBack()}><Ionicons name="arrow-back" size={24} color="#fff" /></TouchableOpacity>
          <Text style={styles.headerTitle}>Mon profil</Text>
          <View style={{ width: 24 }} />
        </View>
      </LinearGradient>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* Avatar */}
          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={pickImage} disabled={saving}>
              {newAvatarUri ? (
                <Image source={{ uri: newAvatarUri }} style={styles.avatarImage} />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <LinearGradient colors={['#4f46e5', '#7c3aed']} style={styles.avatarFallback}>
                  <Text style={styles.avatarText}>{fullname.charAt(0).toUpperCase()}</Text>
                </LinearGradient>
              )}
            </TouchableOpacity>
          </View>

          {/* Formulaire */}
          <View style={styles.formCard}>
            <InputGroup icon="person-outline" label="Nom complet" value={fullname} onChangeText={setFullname} />
            <InputGroup icon="mail-outline" label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
            <InputGroup icon="call-outline" label="Téléphone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
            <InputGroup icon="location-outline" label="Adresse" value={address} onChangeText={setAddress} multiline />
            <Text style={styles.sectionTitle}>Changer le mot de passe</Text>
            <InputGroup icon="lock-closed-outline" label="Nouveau mot de passe" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            <InputGroup icon="shield-checkmark-outline" label="Confirmer" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
          </View>

          <TouchableOpacity style={styles.saveButton} onPress={handleSave} disabled={saving}>
            <LinearGradient colors={saving ? ['#94a3b8', '#64748b'] : ['#4f46e5', '#7c3aed']} style={styles.saveButtonGradient}>
              {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Enregistrer</Text>}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const InputGroup = ({ icon, label, value, onChangeText, ...props }: any) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={styles.inputWrapper}>
      <Ionicons name={icon} size={20} color="#64748b" style={{ marginRight: 12 }} />
      <TextInput style={styles.input} value={value} onChangeText={onChangeText} placeholderTextColor="#94a3b8" {...props} />
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20, borderBottomLeftRadius: 30, borderBottomRightRadius: 30 },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#fff' },
  scrollContent: { padding: 20 },
  avatarContainer: { alignItems: 'center', marginBottom: 20 },
  avatarImage: { width: 100, height: 100, borderRadius: 50, borderWidth: 3, borderColor: '#fff' },
  avatarFallback: { width: 100, height: 100, borderRadius: 50, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 40, fontWeight: '700', color: '#fff' },
  formCard: { backgroundColor: '#fff', borderRadius: 24, padding: 20, marginBottom: 20 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginTop: 16, marginBottom: 12, color: '#1e293b' },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#475569', marginBottom: 6 },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f8fafc', borderRadius: 14, borderWidth: 1, borderColor: '#e2e8f0', paddingHorizontal: 14, height: 48 },
  input: { flex: 1, fontSize: 16, color: '#1e293b' },
  saveButton: { borderRadius: 16, overflow: 'hidden' },
  saveButtonGradient: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 16 },
  saveButtonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});