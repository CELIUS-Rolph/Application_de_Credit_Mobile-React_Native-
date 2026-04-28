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

  // Validations en temps réel
  const [fullnameValid, setFullnameValid] = useState(false);
  const [emailValid, setEmailValid] = useState(false);
  const [phoneValid, setPhoneValid] = useState(true); // Facultatif, donc valide par défaut
  const [passwordsMatch, setPasswordsMatch] = useState(true);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    loadProfile();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    setFullnameValid(fullname.trim().length >= 3);
  }, [fullname]);

  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(email));
  }, [email]);

  useEffect(() => {
    if (phone.length === 0) {
      setPhoneValid(true);
      return;
    }
    const phoneRegex = /^[\d\s+()-]{8,}$/;
    setPhoneValid(phoneRegex.test(phone));
  }, [phone]);

  useEffect(() => {
    if (newPassword.length === 0 && confirmPassword.length === 0) {
      setPasswordsMatch(true);
      return;
    }
    setPasswordsMatch(newPassword === confirmPassword);
  }, [newPassword, confirmPassword]);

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

      if (uploadError) throw new Error(uploadError.message);

      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(filePath);
      return publicUrl;
    } catch (error: any) {
      Alert.alert("Erreur d'upload", error.message);
      return null;
    }
  };

  const handleSave = async () => {
    if (!fullname || !email) return Alert.alert("Validation", "Nom et email requis");
    if (!fullnameValid) return Alert.alert("Validation", "Le nom doit contenir au moins 3 caractères");
    if (!emailValid) return Alert.alert("Validation", "Email invalide");
    if (!phoneValid) return Alert.alert("Validation", "Numéro de téléphone invalide");
    if (newPassword && newPassword !== confirmPassword) return Alert.alert("Validation", "Les mots de passe ne correspondent pas");

    try {
      setSaving(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Non connecté");
      const { data: client } = await supabase.from("clients").select("id").eq("user_id", user.id).single();
      if (!client) throw new Error("Client introuvable");

      let finalAvatarUrl = avatarUrl;
      if (newAvatarUri) {
        const uploaded = await uploadAvatar(client.id);
        if (uploaded) {
          finalAvatarUrl = uploaded;
        } else {
          setSaving(false);
          return;
        }
      }

      const { error: clientError } = await supabase
        .from("clients")
        .update({ fullname, email, phone, address, avatar_url: finalAvatarUrl })
        .eq("id", client.id);

      if (clientError) throw new Error(clientError.message);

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

      setAvatarUrl(finalAvatarUrl);
      setNewAvatarUri(null);

      Alert.alert("✅ Profil mis à jour");
      loadProfile();
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setSaving(false);
    }
  };

  const isFormValid = fullnameValid && emailValid && phoneValid && passwordsMatch;

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#1E3A5F" /></View>;
  }

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === "ios" ? "padding" : "height"}>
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
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Mon profil</Text>
          <View style={{ width: 44 }} />
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          
          {/* Avatar avec icône caméra */}
          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={pickImage} disabled={saving}>
              {newAvatarUri ? (
                <Image source={{ uri: newAvatarUri }} style={styles.avatarImage} />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <LinearGradient colors={['#F59E0B', '#F97316']} style={styles.avatarFallback}>
                  <Text style={styles.avatarText}>{fullname.charAt(0).toUpperCase()}</Text>
                </LinearGradient>
              )}
              <View style={styles.cameraIcon}>
                <Ionicons name="camera" size={16} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarHint}>Appuyez pour changer la photo</Text>
          </View>

          {/* Formulaire */}
          <View style={styles.formCard}>
            <InputGroup 
              icon="person-outline" 
              label="Nom complet" 
              value={fullname} 
              onChangeText={setFullname}
              valid={fullname.length === 0 ? null : fullnameValid}
              errorMessage="Minimum 3 caractères"
            />
            <InputGroup 
              icon="mail-outline" 
              label="Email" 
              value={email} 
              onChangeText={setEmail} 
              keyboardType="email-address" 
              valid={email.length === 0 ? null : emailValid}
              errorMessage="Email invalide"
            />
            <InputGroup 
              icon="call-outline" 
              label="Téléphone" 
              value={phone} 
              onChangeText={setPhone} 
              keyboardType="phone-pad" 
              valid={phone.length === 0 ? null : phoneValid}
              errorMessage="Numéro invalide"
            />
            <InputGroup 
              icon="location-outline" 
              label="Adresse" 
              value={address} 
              onChangeText={setAddress} 
              multiline 
            />

            <View style={styles.separator} />

            <Text style={styles.sectionTitle}>Changer le mot de passe</Text>
            <InputGroup 
              icon="lock-closed-outline" 
              label="Nouveau mot de passe" 
              value={newPassword} 
              onChangeText={setNewPassword} 
              secureTextEntry 
            />
            <InputGroup 
              icon="shield-checkmark-outline" 
              label="Confirmer" 
              value={confirmPassword} 
              onChangeText={setConfirmPassword} 
              secureTextEntry 
              valid={newPassword.length === 0 && confirmPassword.length === 0 ? null : passwordsMatch}
              errorMessage="Les mots de passe ne correspondent pas"
            />
          </View>

          {/* Boutons */}
          <TouchableOpacity 
            style={[styles.saveButton, !isFormValid && styles.saveButtonDisabled]} 
            onPress={handleSave} 
            disabled={!isFormValid || saving}
            activeOpacity={0.8}
          >
            <LinearGradient 
              colors={(!isFormValid || saving) ? ['#94A3B8', '#64748B'] : ['#F59E0B', '#F97316']} 
              style={styles.saveButtonGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
            >
              {saving ? <ActivityIndicator color="#fff" /> : (
                <>
                  <Ionicons name="save-outline" size={20} color="#fff" />
                  <Text style={styles.saveButtonText}>Enregistrer les modifications</Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity style={styles.cancelButton} onPress={() => navigation.goBack()}>
            <Text style={styles.cancelButtonText}>Annuler</Text>
          </TouchableOpacity>

        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// InputGroup amélioré avec validation visuelle
const InputGroup = ({ icon, label, value, onChangeText, valid, errorMessage, ...props }: any) => (
  <View style={styles.inputGroup}>
    <Text style={styles.inputLabel}>{label}</Text>
    <View style={[
      styles.inputWrapper,
      valid === true && styles.inputValid,
      valid === false && styles.inputInvalid
    ]}>
      <Ionicons 
        name={icon} 
        size={20} 
        color={valid === true ? '#10B981' : valid === false ? '#EF4444' : '#6B7280'} 
        style={{ marginRight: 12 }} 
      />
      <TextInput 
        style={styles.input} 
        value={value} 
        onChangeText={onChangeText} 
        placeholderTextColor="#94A3B8" 
        {...props} 
      />
      {valid === true && <Ionicons name="checkmark-circle" size={20} color="#10B981" />}
      {valid === false && <Ionicons name="alert-circle" size={20} color="#EF4444" />}
    </View>
    {valid === false && <Text style={styles.errorText}>{errorMessage}</Text>}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' },
  header: {
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
    shadowColor: '#1E3A5F', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8
  },
  headerContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  scrollContent: { padding: 20, paddingBottom: 40 },
  
  avatarContainer: { alignItems: 'center', marginBottom: 24 },
  avatarImage: { width: 110, height: 110, borderRadius: 55, borderWidth: 3, borderColor: '#FFFFFF' },
  avatarFallback: { width: 110, height: 110, borderRadius: 55, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 44, fontWeight: '700', color: '#FFFFFF' },
  cameraIcon: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: '#F59E0B', width: 36, height: 36, borderRadius: 18,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 3, borderColor: '#FFFFFF'
  },
  avatarHint: { marginTop: 8, color: '#9CA3AF', fontSize: 13 },

  formCard: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, marginBottom: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.05, shadowRadius: 12, elevation: 3
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 16 },
  inputGroup: { marginBottom: 16 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#374151', marginBottom: 8, marginLeft: 4 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F3F4F6', borderRadius: 12, borderWidth: 1.5, borderColor: '#E5E7EB',
    paddingHorizontal: 14, height: 52
  },
  inputValid: { borderColor: '#10B981', backgroundColor: '#F0FDF4' },
  inputInvalid: { borderColor: '#EF4444', backgroundColor: '#FEF2F2' },
  input: { flex: 1, fontSize: 16, color: '#374151', paddingVertical: 0 },
  errorText: { color: '#EF4444', fontSize: 12, marginTop: 4, marginLeft: 4 },
  separator: { height: 1, backgroundColor: '#E5E7EB', marginVertical: 20 },

  saveButton: { borderRadius: 16, overflow: 'hidden', marginBottom: 12,
    shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.35, shadowRadius: 12, elevation: 8
  },
  saveButtonDisabled: { shadowOpacity: 0.1 },
  saveButtonGradient: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 16, gap: 8 },
  saveButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  cancelButton: { alignItems: 'center', paddingVertical: 12 },
  cancelButtonText: { color: '#6B7280', fontSize: 15, fontWeight: '600' },
});