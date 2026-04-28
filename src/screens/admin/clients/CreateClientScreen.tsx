// import { useState, useEffect, useRef } from "react";
// import {
//   View,
//   TextInput,
//   TouchableOpacity,
//   Alert,
//   StyleSheet,
//   Text,
//   ActivityIndicator,
//   KeyboardAvoidingView,
//   Platform,
//   Animated,
//   ScrollView,
//   StatusBar,
//   Image,
// } from "react-native";
// import { LinearGradient } from 'expo-linear-gradient';
// import { Ionicons } from "@expo/vector-icons";
// import * as ImagePicker from "expo-image-picker";
// import { supabase } from "../../../services/supabase";

// export default function CreateClientScreen({ navigation }: any) {
//   const [fullname, setFullname] = useState("");
//   const [phone, setPhone] = useState("");
//   const [address, setAddress] = useState("");
//   const [email, setEmail] = useState("");
//   const [avatarUri, setAvatarUri] = useState<string | null>(null);
//   const [loading, setLoading] = useState(false);
//   const [uploading, setUploading] = useState(false);
  
//   const [fullnameValid, setFullnameValid] = useState(false);
//   const [phoneValid, setPhoneValid] = useState(false);
//   const [emailValid, setEmailValid] = useState(false);
  
//   const fadeAnim = useRef(new Animated.Value(0)).current;
//   const slideAnim = useRef(new Animated.Value(50)).current;
//   const scaleAnim = useRef(new Animated.Value(0.95)).current;

//   useEffect(() => {
//     Animated.parallel([
//       Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
//       Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
//       Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
//     ]).start();
//   }, []);

//   useEffect(() => {
//     setFullnameValid(fullname.trim().length >= 3);
//   }, [fullname]);

//   useEffect(() => {
//     const phoneRegex = /^[\d\s+()-]{8,}$/;
//     setPhoneValid(phoneRegex.test(phone));
//   }, [phone]);

//   useEffect(() => {
//     const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
//     setEmailValid(emailRegex.test(email));
//   }, [email]);

//   const pickImage = async () => {
//     const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
//     if (status !== "granted") {
//       Alert.alert("Permission refusée", "Vous devez autoriser l'accès à la galerie.");
//       return;
//     }

//     const result = await ImagePicker.launchImageLibraryAsync({
//       mediaTypes: 'images',
//       allowsEditing: true,
//       aspect: [1, 1],
//       quality: 0.8,
//     });

//     if (!result.canceled) {
//       setAvatarUri(result.assets[0].uri);
//     }
//   };

//   const uploadClientAvatar = async (clientId: string) => {
//     if (!avatarUri) return null;
//     try {
//       setUploading(true);
//       const response = await fetch(avatarUri);
//       const arrayBuffer = await response.arrayBuffer();
//       const ext = avatarUri.split('.').pop() || 'jpg';
//       const filePath = `clients/${clientId}.${ext}`;

//       const { error: uploadError } = await supabase.storage
//         .from("avatars")
//         .upload(filePath, arrayBuffer, {
//           contentType: `image/${ext}`,
//           upsert: true,
//         });

//       if (uploadError) throw uploadError;

//       const { data: publicUrlData } = supabase.storage
//         .from("avatars")
//         .getPublicUrl(filePath);

//       return publicUrlData.publicUrl;
//     } catch (error: any) {
//       Alert.alert("Erreur upload", error.message);
//       return null;
//     } finally {
//       setUploading(false);
//     }
//   };

//   const handleCreate = async () => {
//     if (loading) return;

//     if (!fullname || !phone || !email) {
//       return Alert.alert("Champs requis", "Veuillez remplir tous les champs obligatoires");
//     }
//     if (!fullnameValid) return Alert.alert("Nom invalide", "Le nom complet doit contenir au moins 3 caractères");
//     if (!emailValid) return Alert.alert("Email invalide", "Veuillez entrer une adresse email valide");
//     if (!phoneValid) return Alert.alert("Téléphone invalide", "Veuillez entrer un numéro de téléphone valide");

//     try {
//       setLoading(true);

//       const { data: newClient, error: insertError } = await supabase
//         .from("clients")
//         .insert([{
//           fullname,
//           phone,
//           address,
//           email,
//         }])
//         .select("id")
//         .single();

//       if (insertError) throw insertError;

//       let avatarUrl = null;
//       if (avatarUri) {
//         avatarUrl = await uploadClientAvatar(newClient.id);
//         if (avatarUrl) {
//           const { error: updateError } = await supabase
//             .from("clients")
//             .update({ avatar_url: avatarUrl })
//             .eq("id", newClient.id);
//           if (updateError) console.log("Erreur mise à jour avatar:", updateError);
//         }
//       }

//       Alert.alert(
//         "Client créé",
//         `${fullname} a été ajouté avec succès`,
//         [{ text: "OK", onPress: () => navigation.goBack() }]
//       );
//     } catch (error: any) {
//       Alert.alert("Erreur", error.message);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const isFormValid = fullnameValid && phoneValid && emailValid;

//   return (
//     <KeyboardAvoidingView 
//       style={styles.container}
//       behavior={Platform.OS === "ios" ? "padding" : "height"}
//     >
//       <StatusBar barStyle="light-content" />
      
//       {/* Fond avec dégradé principal */}
//       <LinearGradient
//         colors={['#1E3A5F', '#3B82F6']}
//         start={{ x: 0, y: 1 }}
//         end={{ x: 1, y: 0 }}
//         style={styles.background}
//       />

//       <View style={styles.decorativeCircle1} />
//       <View style={styles.decorativeCircle2} />

//       <ScrollView 
//         contentContainerStyle={styles.scrollContent}
//         showsVerticalScrollIndicator={false}
//       >
//         <Animated.View 
//           style={[
//             styles.content,
//             {
//               opacity: fadeAnim,
//               transform: [
//                 { translateY: slideAnim },
//                 { scale: scaleAnim }
//               ]
//             }
//           ]}
//         >
//           <View style={styles.header}>
//             <TouchableOpacity 
//               style={styles.backButton}
//               onPress={() => navigation.goBack()}
//             >
//               <Ionicons name="arrow-back" size={24} color="#fff" />
//             </TouchableOpacity>
            
//             <View style={styles.iconContainer}>
//               <LinearGradient
//                 colors={['#F59E0B', '#F97316']}
//                 style={styles.iconGradient}
//               >
//                 <Ionicons name="person-add" size={36} color="#FFFFFF" />
//               </LinearGradient>
//             </View>
            
//             <Text style={styles.title}>Nouveau client</Text>
//             <Text style={styles.subtitle}>
//               Ajoutez un nouveau client à votre portefeuille
//             </Text>
//           </View>

//           <View style={styles.formContainer}>
//             {/* Photo de profil */}
//             <View style={styles.avatarSection}>
//               <TouchableOpacity onPress={pickImage} disabled={loading}>
//                 {avatarUri ? (
//                   <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
//                 ) : (
//                   <LinearGradient
//                     colors={['#1E3A5F', '#3B82F6']}
//                     style={styles.avatarFallback}
//                   >
//                     <Ionicons name="camera" size={30} color="#fff" />
//                   </LinearGradient>
//                 )}
//                 <View style={styles.cameraIcon}>
//                   <Ionicons name="camera" size={14} color="#fff" />
//                 </View>
//               </TouchableOpacity>
//               <Text style={styles.avatarHint}>Photo de profil</Text>
//             </View>

//             {/* Nom complet */}
//             <View style={styles.inputGroup}>
//               <Text style={styles.inputLabel}>
//                 Nom complet <Text style={styles.required}>*</Text>
//               </Text>
//               <View style={[
//                 styles.inputWrapper,
//                 fullname && (fullnameValid ? styles.inputValid : styles.inputInvalid)
//               ]}>
//                 <Ionicons 
//                   name="person-outline" 
//                   size={20} 
//                   color={fullname ? (fullnameValid ? '#10B981' : '#EF4444') : '#64748B'} 
//                   style={styles.inputIcon} 
//                 />
//                 <TextInput
//                   placeholder="Celius Rolph"
//                   placeholderTextColor="#94A3B8"
//                   style={styles.input}
//                   onChangeText={setFullname}
//                   autoCapitalize="words"
//                   value={fullname}
//                   editable={!loading}
//                 />
//                 {fullname && (
//                   <Ionicons 
//                     name={fullnameValid ? "checkmark-circle" : "alert-circle"} 
//                     size={20} 
//                     color={fullnameValid ? '#10B981' : '#EF4444'} 
//                   />
//                 )}
//               </View>
//               {!fullnameValid && fullname.length > 0 && (
//                 <Text style={styles.errorText}>Minimum 3 caractères</Text>
//               )}
//             </View>

//             {/* Email */}
//             <View style={styles.inputGroup}>
//               <Text style={styles.inputLabel}>
//                 Adresse email <Text style={styles.required}>*</Text>
//               </Text>
//               <View style={[
//                 styles.inputWrapper,
//                 email && (emailValid ? styles.inputValid : styles.inputInvalid)
//               ]}>
//                 <Ionicons 
//                   name="mail-outline" 
//                   size={20} 
//                   color={email ? (emailValid ? '#10B981' : '#EF4444') : '#64748B'} 
//                   style={styles.inputIcon} 
//                 />
//                 <TextInput
//                   placeholder="celiusrolph@gmail.com"
//                   placeholderTextColor="#94A3B8"
//                   style={styles.input}
//                   onChangeText={setEmail}
//                   autoCapitalize="none"
//                   keyboardType="email-address"
//                   value={email}
//                   editable={!loading}
//                 />
//                 {email && (
//                   <Ionicons 
//                     name={emailValid ? "checkmark-circle" : "alert-circle"} 
//                     size={20} 
//                     color={emailValid ? '#10B981' : '#EF4444'} 
//                   />
//                 )}
//               </View>
//               {!emailValid && email.length > 0 && (
//                 <Text style={styles.errorText}>Email invalide</Text>
//               )}
//             </View>

//             {/* Téléphone */}
//             <View style={styles.inputGroup}>
//               <Text style={styles.inputLabel}>
//                 Téléphone <Text style={styles.required}>*</Text>
//               </Text>
//               <View style={[
//                 styles.inputWrapper,
//                 phone && (phoneValid ? styles.inputValid : styles.inputInvalid)
//               ]}>
//                 <Ionicons 
//                   name="call-outline" 
//                   size={20} 
//                   color={phone ? (phoneValid ? '#10B981' : '#EF4444') : '#64748B'} 
//                   style={styles.inputIcon} 
//                 />
//                 <TextInput
//                   placeholder="+509 1234 5678"
//                   placeholderTextColor="#94A3B8"
//                   style={styles.input}
//                   onChangeText={setPhone}
//                   keyboardType="phone-pad"
//                   value={phone}
//                   editable={!loading}
//                 />
//                 {phone && (
//                   <Ionicons 
//                     name={phoneValid ? "checkmark-circle" : "alert-circle"} 
//                     size={20} 
//                     color={phoneValid ? '#10B981' : '#EF4444'} 
//                   />
//                 )}
//               </View>
//               {!phoneValid && phone.length > 0 && (
//                 <Text style={styles.errorText}>Numéro de téléphone invalide</Text>
//               )}
//             </View>

//             {/* Adresse */}
//             <View style={styles.inputGroup}>
//               <Text style={styles.inputLabel}>
//                 Adresse <Text style={styles.optional}>(optionnel)</Text>
//               </Text>
//               <View style={styles.inputWrapper}>
//                 <Ionicons 
//                   name="location-outline" 
//                   size={20} 
//                   color="#64748B" 
//                   style={styles.inputIcon} 
//                 />
//                 <TextInput
//                   placeholder="123 rue petion, Saint_Marc, Haiti"
//                   placeholderTextColor="#94A3B8"
//                   style={[styles.input, styles.textArea]}
//                   onChangeText={setAddress}
//                   multiline
//                   numberOfLines={3}
//                   textAlignVertical="top"
//                   value={address}
//                   editable={!loading}
//                 />
//               </View>
//             </View>

//             {/* Récapitulatif */}
//             {isFormValid && (
//               <View style={styles.summaryCard}>
//                 <Text style={styles.summaryTitle}>Récapitulatif</Text>
//                 <View style={styles.summaryRow}>
//                   <Ionicons name="person" size={16} color="#6B7280" />
//                   <Text style={styles.summaryText}>{fullname}</Text>
//                 </View>
//                 <View style={styles.summaryRow}>
//                   <Ionicons name="mail" size={16} color="#6B7280" />
//                   <Text style={styles.summaryText}>{email}</Text>
//                 </View>
//                 <View style={styles.summaryRow}>
//                   <Ionicons name="call" size={16} color="#6B7280" />
//                   <Text style={styles.summaryText}>{phone}</Text>
//                 </View>
//                 {address && (
//                   <View style={styles.summaryRow}>
//                     <Ionicons name="location" size={16} color="#6B7280" />
//                     <Text style={styles.summaryText} numberOfLines={2}>{address}</Text>
//                   </View>
//                 )}
//               </View>
//             )}

//             {/* Boutons */}
//             <TouchableOpacity
//               style={[
//                 styles.createButton,
//                 (!isFormValid || loading) && styles.createButtonDisabled
//               ]}
//               onPress={handleCreate}
//               disabled={!isFormValid || loading}
//               activeOpacity={0.8}
//             >
//               <LinearGradient
//                 colors={(!isFormValid || loading) ? ['#94A3B8', '#64748B'] : ['#F59E0B', '#F97316']}
//                 start={{ x: 0, y: 0 }}
//                 end={{ x: 1, y: 0 }}
//                 style={styles.createButtonGradient}
//               >
//                 {loading ? (
//                   <ActivityIndicator color="#fff" />
//                 ) : (
//                   <>
//                     <Text style={styles.createButtonText}>Créer le client</Text>
//                     <Ionicons name="checkmark-circle" size={20} color="#fff" />
//                   </>
//                 )}
//               </LinearGradient>
//             </TouchableOpacity>

//             <TouchableOpacity
//               style={styles.cancelButton}
//               onPress={() => navigation.goBack()}
//             >
//               <Text style={styles.cancelButtonText}>Annuler</Text>
//             </TouchableOpacity>
//           </View>
//         </Animated.View>
//       </ScrollView>
//     </KeyboardAvoidingView>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//   },
//   background: {
//     position: 'absolute',
//     left: 0,
//     right: 0,
//     top: 0,
//     bottom: 0,
//   },
//   decorativeCircle1: {
//     position: 'absolute',
//     top: -50,
//     right: -50,
//     width: 200,
//     height: 200,
//     borderRadius: 100,
//     backgroundColor: 'rgba(255, 255, 255, 0.06)',
//   },
//   decorativeCircle2: {
//     position: 'absolute',
//     bottom: -30,
//     left: -30,
//     width: 150,
//     height: 150,
//     borderRadius: 75,
//     backgroundColor: 'rgba(255, 255, 255, 0.04)',
//   },
//   scrollContent: {
//     flexGrow: 1,
//     paddingBottom: 40,
//   },
//   content: {
//     flex: 1,
//     paddingHorizontal: 20,
//     paddingTop: 60,
//   },
//   header: {
//     alignItems: 'center',
//     marginBottom: 30,
//   },
//   backButton: {
//     position: 'absolute',
//     left: 0,
//     top: -10,
//     width: 44,
//     height: 44,
//     borderRadius: 22,
//     backgroundColor: 'rgba(255, 255, 255, 0.15)',
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   iconContainer: {
//     marginBottom: 16,
//   },
//   iconGradient: {
//     width: 70,
//     height: 70,
//     borderRadius: 20,
//     justifyContent: 'center',
//     alignItems: 'center',
//     shadowColor: '#F59E0B',
//     shadowOffset: { width: 0, height: 8 },
//     shadowOpacity: 0.35,
//     shadowRadius: 16,
//     elevation: 10,
//   },
//   title: {
//     fontSize: 30,
//     fontWeight: '800',
//     color: '#FFFFFF',
//     letterSpacing: -0.5,
//     marginBottom: 6,
//   },
//   subtitle: {
//     fontSize: 15,
//     color: '#E0E7FF',
//     textAlign: 'center',
//     lineHeight: 22,
//   },
//   formContainer: {
//     backgroundColor: '#FFFFFF',
//     borderRadius: 16,
//     padding: 24,
//     shadowColor: '#000',
//     shadowOffset: { width: 0, height: 10 },
//     shadowOpacity: 0.08,
//     shadowRadius: 20,
//     elevation: 10,
//   },
//   avatarSection: {
//     alignItems: 'center',
//     marginBottom: 24,
//   },
//   avatarImage: {
//     width: 110,
//     height: 110,
//     borderRadius: 55,
//     borderWidth: 3,
//     borderColor: '#FFFFFF',
//   },
//   avatarFallback: {
//     width: 110,
//     height: 110,
//     borderRadius: 55,
//     justifyContent: 'center',
//     alignItems: 'center',
//     backgroundColor: '#E5E7EB',
//     borderWidth: 3,
//     borderColor: '#FFFFFF',
//   },
//   cameraIcon: {
//     position: 'absolute',
//     bottom: 0,
//     right: 0,
//     backgroundColor: '#F59E0B',
//     width: 36,
//     height: 36,
//     borderRadius: 18,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderWidth: 3,
//     borderColor: '#FFFFFF',
//   },
//   avatarHint: {
//     marginTop: 8,
//     color: '#6B7280',
//     fontSize: 13,
//   },
//   inputGroup: {
//     marginBottom: 20,
//   },
//   inputLabel: {
//     fontSize: 14,
//     fontWeight: '600',
//     color: '#374151',
//     marginBottom: 8,
//     marginLeft: 4,
//   },
//   required: {
//     color: '#EF4444',
//   },
//   optional: {
//     color: '#9CA3AF',
//     fontWeight: '400',
//     fontSize: 12,
//   },
//   inputWrapper: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#F3F4F6',
//     borderRadius: 12,
//     borderWidth: 1.5,
//     borderColor: '#E5E7EB',
//     paddingHorizontal: 16,
//     minHeight: 56,
//   },
//   inputValid: {
//     borderColor: '#10B981',
//     backgroundColor: '#F0FDF4',
//   },
//   inputInvalid: {
//     borderColor: '#EF4444',
//     backgroundColor: '#FEF2F2',
//   },
//   inputIcon: {
//     marginRight: 12,
//   },
//   input: {
//     flex: 1,
//     fontSize: 16,
//     color: '#374151',
//     paddingVertical: 16,
//   },
//   textArea: {
//     minHeight: 80,
//     paddingTop: 16,
//   },
//   errorText: {
//     color: '#EF4444',
//     fontSize: 12,
//     marginTop: 4,
//     marginLeft: 4,
//   },
//   summaryCard: {
//     backgroundColor: '#F3F4F6',
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 24,
//     borderWidth: 1,
//     borderColor: '#E5E7EB',
//   },
//   summaryTitle: {
//     fontSize: 14,
//     fontWeight: '700',
//     color: '#374151',
//     marginBottom: 12,
//     textTransform: 'uppercase',
//     letterSpacing: 0.5,
//   },
//   summaryRow: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     marginBottom: 8,
//     gap: 10,
//   },
//   summaryText: {
//     fontSize: 14,
//     color: '#374151',
//     flex: 1,
//   },
//   createButton: {
//     borderRadius: 16,
//     overflow: 'hidden',
//     shadowColor: '#F59E0B',
//     shadowOffset: { width: 0, height: 6 },
//     shadowOpacity: 0.35,
//     shadowRadius: 12,
//     elevation: 8,
//     marginBottom: 12,
//   },
//   createButtonDisabled: {
//     shadowOpacity: 0.1,
//   },
//   createButtonGradient: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     justifyContent: 'center',
//     paddingVertical: 16,
//     gap: 8,
//   },
//   createButtonText: {
//     color: '#FFFFFF',
//     fontSize: 18,
//     fontWeight: '700',
//   },
//   cancelButton: {
//     alignItems: 'center',
//     paddingVertical: 12,
//   },
//   cancelButtonText: {
//     color: '#6B7280',
//     fontSize: 15,
//     fontWeight: '600',
//   },
// });













































































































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
import { createClientAccount } from "../../../services/authService"; // ← NOUVEAU

export default function CreateClientScreen({ navigation }: any) {
  const [fullname, setFullname] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  
  const [fullnameValid, setFullnameValid] = useState(false);
  const [phoneValid, setPhoneValid] = useState(false);
  const [emailValid, setEmailValid] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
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

  const uploadClientAvatar = async (userId: string) => {
    if (!avatarUri) return null;
    try {
      setUploading(true);
      const response = await fetch(avatarUri);
      const arrayBuffer = await response.arrayBuffer();
      const ext = avatarUri.split('.').pop() || 'jpg';
      const filePath = `clients/${userId}.${ext}`;  // on utilise userId (id de l'utilisateur auth)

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

  // ✅ handleCreate modifiée pour utiliser createClientAccount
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

      // Créer le compte client (auth.users + users + clients)
      const user = await createClientAccount(fullname, email, phone, address);

      // Upload de l'avatar si présent (utilise user.id, identifiant auth)
      if (avatarUri) {
        const avatarUrl = await uploadClientAvatar(user.id);
        if (avatarUrl) {
          const { error: updateError } = await supabase
            .from("clients")
            .update({ avatar_url: avatarUrl })
            .eq("user_id", user.id);
          if (updateError) console.log("Erreur mise à jour avatar:", updateError);
        }
      }

      Alert.alert(
        "✅ Client créé",
        `${fullname} a été ajouté avec succès.\nMot de passe par défaut : CreditAppClient2026`,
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
      
      {/* Fond avec dégradé principal */}
      <LinearGradient
        colors={['#1E3A5F', '#3B82F6']}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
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
                colors={['#F59E0B', '#F97316']}
                style={styles.iconGradient}
              >
                <Ionicons name="person-add" size={36} color="#FFFFFF" />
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
                    colors={['#1E3A5F', '#3B82F6']}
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
                  color={fullname ? (fullnameValid ? '#10B981' : '#EF4444') : '#64748B'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="Celius Rolph"
                  placeholderTextColor="#94A3B8"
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
                    color={fullnameValid ? '#10B981' : '#EF4444'} 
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
                  color={email ? (emailValid ? '#10B981' : '#EF4444') : '#64748B'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="celiusrolph@gmail.com"
                  placeholderTextColor="#94A3B8"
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
                    color={emailValid ? '#10B981' : '#EF4444'} 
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
                  color={phone ? (phoneValid ? '#10B981' : '#EF4444') : '#64748B'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="+509 1234 5678"
                  placeholderTextColor="#94A3B8"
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
                    color={phoneValid ? '#10B981' : '#EF4444'} 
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
                  color="#64748B" 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="123 rue petion, Saint_Marc, Haiti"
                  placeholderTextColor="#94A3B8"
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
                  <Ionicons name="person" size={16} color="#6B7280" />
                  <Text style={styles.summaryText}>{fullname}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="mail" size={16} color="#6B7280" />
                  <Text style={styles.summaryText}>{email}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Ionicons name="call" size={16} color="#6B7280" />
                  <Text style={styles.summaryText}>{phone}</Text>
                </View>
                {address && (
                  <View style={styles.summaryRow}>
                    <Ionicons name="location" size={16} color="#6B7280" />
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
                colors={(!isFormValid || loading) ? ['#94A3B8', '#64748B'] : ['#F59E0B', '#F97316']}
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
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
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
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    color: '#E0E7FF',
    textAlign: 'center',
    lineHeight: 22,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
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
    borderColor: '#FFFFFF',
  },
  avatarFallback: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E5E7EB',
    borderWidth: 3,
    borderColor: '#FFFFFF',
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
    color: '#6B7280',
    fontSize: 13,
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
  optional: {
    color: '#9CA3AF',
    fontWeight: '400',
    fontSize: 12,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    minHeight: 56,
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
    paddingVertical: 16,
  },
  textArea: {
    minHeight: 80,
    paddingTop: 16,
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  summaryCard: {
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#374151',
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
    color: '#374151',
    flex: 1,
  },
  createButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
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
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  cancelButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: '#6B7280',
    fontSize: 15,
    fontWeight: '600',
  },
});