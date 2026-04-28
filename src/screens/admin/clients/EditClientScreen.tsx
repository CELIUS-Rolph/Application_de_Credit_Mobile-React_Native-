import { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  StatusBar,
  Image,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { supabase } from "../../../services/supabase";

export default function EditClientScreen({ navigation, route }: any) {
  const { clientId } = route.params;
  
  const [fullname, setFullname] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [newAvatarUri, setNewAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  
  const [fullnameValid, setFullnameValid] = useState(false);
  const [emailValid, setEmailValid] = useState(false);
  const [phoneValid, setPhoneValid] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    loadClient();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
    ]).start();
  }, [clientId]);

  const loadClient = async () => {
    try {
      const { data, error } = await supabase
        .from("clients")
        .select("*")
        .eq("id", clientId)
        .single();
      if (error) throw error;
      setFullname(data.fullname || "");
      setEmail(data.email || "");
      setPhone(data.phone || "");
      setAddress(data.address || "");
      setAvatarUrl(data.avatar_url || null);
      setFullnameValid((data.fullname || "").trim().length >= 3);
      setEmailValid(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || ""));
      setPhoneValid(/^[\d\s+()-]{8,}$/.test(data.phone || ""));
    } catch (error: any) {
      Alert.alert("Erreur", "Impossible de charger les informations du client");
      navigation.goBack();
    } finally {
      setInitialLoading(false);
    }
  };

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
      setNewAvatarUri(result.assets[0].uri);
    }
  };

  const uploadClientAvatar = async () => {
    if (!newAvatarUri) return null;
    try {
      setUploading(true);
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

  const handleFullnameChange = (value: string) => {
    setFullname(value);
    setFullnameValid(value.trim().length >= 3);
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailValid(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
  };

  const handlePhoneChange = (value: string) => {
    setPhone(value);
    setPhoneValid(/^[\d\s+()-]{8,}$/.test(value));
  };

  const handleSave = async () => {
    if (!fullnameValid || !emailValid || !phoneValid) {
      return Alert.alert("Validation", "Veuillez corriger les champs invalides");
    }

    try {
      setLoading(true);

      let finalAvatarUrl = avatarUrl;
      if (newAvatarUri) {
        const uploadedUrl = await uploadClientAvatar();
        if (uploadedUrl) {
          finalAvatarUrl = uploadedUrl;
        }
      }

      const { error } = await supabase
        .from("clients")
        .update({
          fullname,
          email,
          phone,
          address,
          avatar_url: finalAvatarUrl,
          updated_at: new Date(),
        })
        .eq("id", clientId);

      if (error) throw error;

      Alert.alert("Succès", "Client mis à jour avec succès", [
        { text: "OK", onPress: () => navigation.goBack() }
      ]);
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = fullnameValid && emailValid && phoneValid;

  if (initialLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    );
  }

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
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          
          <Text style={styles.headerTitle}>Modifier le client</Text>
          
          {/* Bouton Enregistrer avec dégradé succès */}
          <TouchableOpacity 
            style={[styles.saveButton, (!isFormValid || loading) && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={!isFormValid || loading}
          >
            <LinearGradient
              colors={(!isFormValid || loading) ? ['#94A3B8', '#64748B'] : ['#10B981', '#34D399']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveButtonGradient}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveButtonText}>Enregistrer</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View
          style={[
            styles.contentInner,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          {/* Avatar éditable */}
          <View style={styles.avatarContainer}>
            <TouchableOpacity onPress={pickImage} disabled={loading}>
              {newAvatarUri ? (
                <Image source={{ uri: newAvatarUri }} style={styles.avatarImage} />
              ) : avatarUrl ? (
                <Image source={{ uri: avatarUrl }} style={styles.avatarImage} />
              ) : (
                <LinearGradient
                  colors={['#1E3A5F', '#3B82F6']}
                  style={styles.avatarFallback}
                >
                  <Text style={styles.avatarText}>
                    {fullname ? fullname.charAt(0).toUpperCase() : 'C'}
                  </Text>
                </LinearGradient>
              )}
              <View style={styles.cameraIcon}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            </TouchableOpacity>
            <Text style={styles.avatarHint}>Appuyez pour changer la photo</Text>
          </View>

          {/* Formulaire */}
          <View style={styles.formCard}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Nom complet <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputWrapper,
                fullname && (fullnameValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons name="person-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                <TextInput
                  placeholder="Celius Rolph"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  value={fullname}
                  onChangeText={handleFullnameChange}
                  autoCapitalize="words"
                />
                {fullname && (
                  <Ionicons 
                    name={fullnameValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={fullnameValid ? '#10B981' : '#EF4444'} 
                  />
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Email <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputWrapper,
                email && (emailValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons name="mail-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                <TextInput
                  placeholder="celiusrolph@gmail.com"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  value={email}
                  onChangeText={handleEmailChange}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                {email && (
                  <Ionicons 
                    name={emailValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={emailValid ? '#10B981' : '#EF4444'} 
                  />
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Téléphone <Text style={styles.required}>*</Text>
              </Text>
              <View style={[
                styles.inputWrapper,
                phone && (phoneValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons name="call-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                <TextInput
                  placeholder="+3"
                  placeholderTextColor="#94A3B8"
                  style={styles.input}
                  value={phone}
                  onChangeText={handlePhoneChange}
                  keyboardType="phone-pad"
                />
                {phone && (
                  <Ionicons 
                    name={phoneValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={phoneValid ? '#10B981' : '#EF4444'} 
                  />
                )}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Adresse</Text>
              <View style={styles.inputWrapper}>
                <Ionicons name="location-outline" size={20} color="#6B7280" style={styles.inputIcon} />
                <TextInput
                  placeholder="123 rue petion, Saint_Marc, Haiti"
                  placeholderTextColor="#94A3B8"
                  style={[styles.input, styles.textArea]}
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>
            </View>
          </View>

          <TouchableOpacity 
            style={styles.deleteButton}
            onPress={() => Alert.alert(
              "Supprimer le client",
              "Êtes-vous sûr de vouloir supprimer ce client ? Cette action est irréversible.",
              [
                { text: "Annuler", style: "cancel" },
                { text: "Supprimer", style: "destructive", onPress: handleDelete }
              ]
            )}
          >
            <Ionicons name="trash-outline" size={18} color="#EF4444" />
            <Text style={styles.deleteButtonText}>Supprimer le client</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );

  async function handleDelete() {
    try {
      setLoading(true);
      const { error } = await supabase
        .from("clients")
        .delete()
        .eq("id", clientId);
      if (error) throw error;

      Alert.alert("Succès", "Client supprimé avec succès", [
        { text: "OK", onPress: () => navigation.navigate("Clients") }
      ]);
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 14,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#1E3A5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  saveButton: {
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  saveButtonDisabled: {
    shadowOpacity: 0.1,
  },
  saveButtonGradient: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 15,
  },
  content: {
    flex: 1,
  },
  contentInner: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarFallback: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 38,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#F59E0B',
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  avatarHint: {
    marginTop: 8,
    color: '#9CA3AF',
    fontSize: 13,
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginLeft: 4,
  },
  required: {
    color: '#EF4444',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    minHeight: 54,
  },
  inputValid: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  inputInvalid: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    paddingVertical: 14,
  },
  textArea: {
    minHeight: 90,
    paddingTop: 14,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
    paddingVertical: 14,
    gap: 8,
  },
  deleteButtonText: {
    color: '#EF4444',
    fontSize: 15,
    fontWeight: '600',
  },
});