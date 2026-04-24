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
  Image,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "../../../services/supabase";

export default function CreateClientScreen({ navigation }: any) {
  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  // Validations
  const [fullnameValid, setFullnameValid] = useState(false);
  const [phoneValid, setPhoneValid] = useState(false);
  const [emailValid, setEmailValid] = useState(false);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    setFullnameValid(fullname.trim().length >= 3);
  }, [fullname]);

  useEffect(() => {
    const phoneRegex = /^[\d\s+()-]{8,}$/;
    setPhoneValid(phoneRegex.test(phone));
  }, [phone]);

  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(email));
  }, [email]);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert("Permission refusée", "Vous devez autoriser l'accès à la galerie.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const uploadClientAvatar = async (clientId: string) => {
    if (!avatarUri) return null;
    try {
      setUploading(true);
      const response = await fetch(avatarUri);
      const arrayBuffer = await response.arrayBuffer();
      const ext = avatarUri.split('.').pop() || 'jpg';
      const filePath = `clients/${clientId}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, arrayBuffer, {
          contentType: `image/${ext}`,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      return publicUrlData.publicUrl;
    } catch (error: any) {
      Alert.alert("Erreur upload", error.message);
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleCreate = async () => {
    if (loading) return;

    if (!fullname || !phone || !email) {
      return Alert.alert("Champs requis", "Veuillez remplir tous les champs obligatoires");
    }
    if (!fullnameValid) return Alert.alert("Nom invalide", "Le nom complet doit contenir au moins 3 caractères");
    if (!emailValid) return Alert.alert("Email invalide", "Veuillez entrer une adresse email valide");
    if (!phoneValid) return Alert.alert("Téléphone invalide", "Veuillez entrer un numéro de téléphone valide");

    try {
      setLoading(true);

      // Insérer le client
      const { data: newClient, error: insertError } = await supabase
        .from("clients")
        .insert([{
          fullname,
          phone,
          address,
          email,
        }])
        .select("id")
        .single();

      if (insertError) throw insertError;

      let avatarUrl = null;
      if (avatarUri) {
        avatarUrl = await uploadClientAvatar(newClient.id);
        if (avatarUrl) {
          // Mettre à jour l'URL de l'avatar
          const { error: updateError } = await supabase
            .from("clients")
            .update({ avatar_url: avatarUrl })
            .eq("id", newClient.id);
          if (updateError) console.log("Erreur mise à jour avatar:", updateError);
        }
      }

      Alert.alert(
        "Client créé",
        `${fullname} a été ajouté avec succès`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = fullnameValid && phoneValid && emailValid;

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" />
      
      <LinearGradient
        colors={['#4f46e5', '#7c3aed', '#4338ca']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.background}
      />

      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View 
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [
                { translateY: slideAnim },
                { scale: scaleAnim }
              ]
            }
          ]}
        >
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            
            <View style={styles.iconContainer}>
              <LinearGradient
                colors={['#fff', '#e0e7ff']}
                style={styles.iconGradient}
              >
                <Ionicons name="person-add" size={36} color="#4f46e5" />
              </LinearGradient>
            </View>
            
            <Text style={styles.title}>Nouveau client</Text>
            <Text style={styles.subtitle}>
              Ajoutez un nouveau client à votre portefeuille
            </Text>
          </View>

          <View style={styles.formContainer}>
            {/* Photo de profil */}
            <View style={styles.avatarSection}>
              <TouchableOpacity onPress={pickImage} disabled={loading}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
                ) : (
                  <LinearGradient
                    colors={['#4f46e5', '#7c3aed']}
                    style={styles.avatarFallback}
                  >
                    <Ionicons name="camera" size={30} color="#fff" />
                  </LinearGradient>
                )}
                <View style={styles.cameraIcon}>
                  <Ionicons name="camera" size={14} color="#fff" />
                </View>
              </TouchableOpacity>
              <Text style={styles.avatarHint}>Photo de profil</Text>
            </View>

            {/* Nom complet */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Nom complet <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputWrapper,
                fullname && (fullnameValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons 
                  name="person-outline" 
                  size={20} 
                  color={fullname ? (fullnameValid ? '#10b981' : '#ef4444') : '#64748b'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="Celius Rolph"
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                  onChangeText={setFullname}
                  autoCapitalize="words"
                  value={fullname}
                  editable={!loading}
                />
                {fullname && (
                  <Ionicons 
                    name={fullnameValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={fullnameValid ? '#10b981' : '#ef4444'} 
                  />
                )}
              </View>
              {!fullnameValid && fullname.length > 0 && (
                <Text style={styles.errorText}>Minimum 3 caractères</Text>
              )}
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Adresse email <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputWrapper,
                email && (emailValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons 
                  name="mail-outline" 
                  size={20} 
                  color={email ? (emailValid ? '#10b981' : '#ef4444') : '#64748b'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="celiusrolph@gmail.com"
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  value={email}
                  editable={!loading}
                />
                {email && (
                  <Ionicons 
                    name={emailValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={emailValid ? '#10b981' : '#ef4444'} 
                  />
                )}
              </View>
              {!emailValid && email.length > 0 && (
                <Text style={styles.errorText}>Email invalide</Text>
              )}
            </View>

            {/* Téléphone */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Téléphone <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputWrapper,
                phone && (phoneValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons 
                  name="call-outline" 
                  size={20} 
                  color={phone ? (phoneValid ? '#10b981' : '#ef4444') : '#64748b'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="+509 1234 5678"
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  value={phone}
                  editable={!loading}
                />
                {phone && (
                  <Ionicons 
                    name={phoneValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={phoneValid ? '#10b981' : '#ef4444'} 
                  />
                )}
              </View>
              {!phoneValid && phone.length > 0 && (
                <Text style={styles.errorText}>Numéro de téléphone invalide</Text>
              )}
            </View>

            {/* Adresse */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Adresse <Text style={styles.optional}>(optionnel)</Text>
              </Text>
              <View style={styles.inputWrapper}>
                <Ionicons 
                  name="location-outline" 
                  size={20} 
                  color="#64748b" 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="123 rue petion, Saint_Marc, Haiti"
                  placeholderTextColor="#94a3b8"
                  style={[styles.input, styles.textArea]}
                  onChangeText={setAddress}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  value={address}
                  editable={!loading}
                />
              </View>
            </View>

            {/* Récapitulatif */}
            {isFormValid && (
              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Récapitulatif</Text>
                <View style={styles.summaryRow}>
                  <Ionicons name="person" size={16} color="#64748b" />
                  <Text style={styles.summaryText}>{fullname}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="mail" size={16} color="#64748b" />
                  <Text style={styles.summaryText}>{email}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="call" size={16} color="#64748b" />
                  <Text style={styles.summaryText}>{phone}</Text>
                </View>
                {address && (
                  <View style={styles.summaryRow}>
                    <Ionicons name="location" size={16} color="#64748b" />
                    <Text style={styles.summaryText} numberOfLines={2}>{address}</Text>
                  </View>
                )}
              </View>
            )}

            {/* Boutons */}
            <TouchableOpacity
              style={[
                styles.createButton,
                (!isFormValid || loading) && styles.createButtonDisabled
              ]}
              onPress={handleCreate}
              disabled={!isFormValid || loading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={(!isFormValid || loading) ? ['#94a3b8', '#64748b'] : ['#4f46e5', '#7c3aed']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.createButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.createButtonText}>Créer le client</Text>
                    <Ionicons name="checkmark-circle" size={20} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.cancelButtonText}>Annuler</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
  },
  decorativeCircle1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: -10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconContainer: {
    marginBottom: 16,
  },
  iconGradient: {
    width: 70,
    height: 70,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 10,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: '#e0e7ff',
    textAlign: 'center',
    lineHeight: 22,
  },
  formContainer: {
    backgroundColor: '#fff',
    borderRadius: 32,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarImage: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 3,
    borderColor: '#fff',
  },
  avatarFallback: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#e2e8f0',
    borderWidth: 3,
    borderColor: '#fff',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#4f46e5',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  avatarHint: {
    marginTop: 8,
    color: '#64748b',
    fontSize: 13,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 8,
    marginLeft: 4,
  },
  required: {
    color: '#ef4444',
  },
  optional: {
    color: '#94a3b8',
    fontWeight: '400',
    fontSize: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    minHeight: 56,
  },
  inputValid: {
    borderColor: '#10b981',
    backgroundColor: '#f0fdf4',
  },
  inputInvalid: {
    borderColor: '#ef4444',
    backgroundColor: '#fef2f2',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
    paddingVertical: 16,
  },
  textArea: {
    minHeight: 80,
    paddingTop: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  summaryCard: {
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  summaryText: {
    fontSize: 14,
    color: '#1e293b',
    flex: 1,
  },
  createButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
    marginBottom: 12,
  },
  createButtonDisabled: {
    shadowOpacity: 0.1,
  },
  createButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: '#64748b',
    fontSize: 15,
    fontWeight: '600',
  },
});