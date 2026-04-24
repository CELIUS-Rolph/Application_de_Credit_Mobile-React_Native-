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
  Dimensions,
  StatusBar,
  ScrollView,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from "@expo/vector-icons";
import { register } from "../../services/authService";

const { width, height } = Dimensions.get('window');

export default function RegisterScreen({ navigation }: any) {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Validations en temps réel
  const [usernameValid, setUsernameValid] = useState(false);
  const [emailValid, setEmailValid] = useState(false);
  const [passwordValid, setPasswordValid] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0);
  const [passwordsMatch, setPasswordsMatch] = useState(false);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const strengthAnim = useRef(new Animated.Value(0)).current;

  // Animation d'entrée
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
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

  // Validation email en temps réel
  useEffect(() => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    setEmailValid(emailRegex.test(email));
  }, [email]);

  // Validation nom d'utilisateur
  useEffect(() => {
    setUsernameValid(username.length >= 3);
  }, [username]);

  // Validation et force du mot de passe
  useEffect(() => {
    const hasMinLength = password.length >= 8;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);
    
    const strength = [
      hasMinLength,
      hasUpperCase,
      hasLowerCase,
      hasNumber,
      hasSpecialChar
    ].filter(Boolean).length;
    
    setPasswordStrength(strength);
    setPasswordValid(hasMinLength);
    
    // Animation de la barre de force
    Animated.timing(strengthAnim, {
      toValue: strength,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [password]);

  // Vérification correspondance des mots de passe
  useEffect(() => {
    setPasswordsMatch(password === confirmPassword && password.length > 0);
  }, [password, confirmPassword]);

  const getStrengthColor = () => {
    if (passwordStrength <= 2) return '#ef4444';
    if (passwordStrength <= 3) return '#f59e0b';
    if (passwordStrength <= 4) return '#10b981';
    return '#059669';
  };

  const getStrengthText = () => {
    if (passwordStrength <= 2) return 'Faible';
    if (passwordStrength <= 3) return 'Moyen';
    if (passwordStrength <= 4) return 'Fort';
    return 'Très fort';
  };

  const handleRegister = async () => {
    if (loading) return;

    if (!username || !email || !password || !confirmPassword) {
      return Alert.alert("Erreur", "Tous les champs sont obligatoires");
    }

    if (!usernameValid) {
      return Alert.alert("Erreur", "Le nom d'utilisateur doit contenir au moins 3 caractères");
    }

    if (!emailValid) {
      return Alert.alert("Erreur", "Veuillez entrer une adresse email valide");
    }

    if (!passwordValid) {
      return Alert.alert(
        "Erreur",
        "Le mot de passe doit contenir au moins 8 caractères"
      );
    }

    if (!passwordsMatch) {
      return Alert.alert("Erreur", "Les mots de passe ne correspondent pas");
    }

    try {
      setLoading(true);
      const { role } = await register(username, email, password);
      
      Alert.alert(
        "Inscription réussie",
        `Votre compte ${role === 'SUPER_ADMIN' ? 'Super Administrateur' : 'Administrateur'} a été créé avec succès.`,
        [{ text: "Se connecter", onPress: () => navigation.navigate("Login") }]
      );
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = usernameValid && emailValid && passwordValid && passwordsMatch;

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <StatusBar barStyle="light-content" />
      
      {/* Fond avec dégradé */}
      <LinearGradient
        colors={['#4f46e5', '#7c3aed', '#4338ca', '#1e1b4b']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.background}
      />

      {/* Formes décoratives */}
      <View style={styles.decorativeCircle1} />
      <View style={styles.decorativeCircle2} />
      <View style={styles.decorativeCircle3} />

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
          {/* En-tête */}
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            
            <View style={styles.logoContainer}>
              <LinearGradient
                colors={['#fff', '#e0e7ff']}
                style={styles.logoGradient}
              >
                <Ionicons name="person-add" size={40} color="#4f46e5" />
              </LinearGradient>
            </View>
            
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>
              Rejoignez ROLPH APP DE CREDIT et commencez à gérer vos crédits
            </Text>
          </View>

          {/* Formulaire */}
          <BlurView intensity={20} tint="light" style={styles.formContainer}>
            {/* Nom d'utilisateur */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Nom d'utilisateur</Text>
              <View style={[
                styles.inputWrapper,
                username && (usernameValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons 
                  name="person-outline" 
                  size={20} 
                  color={username ? (usernameValid ? '#10b981' : '#ef4444') : '#64748b'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="Rolph"
                  placeholderTextColor="#94a3b8"
                  style={styles.input}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  value={username}
                  editable={!loading}
                />
                {username && (
                  <Ionicons 
                    name={usernameValid ? "checkmark-circle" : "alert-circle"} 
                    size={20} 
                    color={usernameValid ? '#10b981' : '#ef4444'} 
                  />
                )}
              </View>
              {!usernameValid && username.length > 0 && (
                <Text style={styles.errorText}>Minimum 3 caractères</Text>
              )}
            </View>

            {/* Email */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Adresse email</Text>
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
                  placeholder="celiusrolphmail.com"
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

            {/* Mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Mot de passe</Text>
              <View style={[
                styles.inputWrapper,
                password && (passwordValid ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons 
                  name="lock-closed-outline" 
                  size={20} 
                  color={password ? (passwordValid ? '#10b981' : '#ef4444') : '#64748b'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="Minimum 8 caractères"
                  placeholderTextColor="#94a3b8"
                  style={[styles.input, { paddingRight: 50 }]}
                  secureTextEntry={!showPassword}
                  onChangeText={setPassword}
                  value={password}
                  editable={!loading}
                />
                <TouchableOpacity 
                  style={styles.eyeButton}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons 
                    name={showPassword ? "eye-off-outline" : "eye-outline"} 
                    size={20} 
                    color="#64748b" 
                  />
                </TouchableOpacity>
              </View>
              
              {/* Indicateur de force du mot de passe */}
              {password.length > 0 && (
                <View style={styles.strengthContainer}>
                  <View style={styles.strengthHeader}>
                    <Text style={styles.strengthLabel}>Force du mot de passe</Text>
                    <Text style={[styles.strengthValue, { color: getStrengthColor() }]}>
                      {getStrengthText()}
                    </Text>
                  </View>
                  <View style={styles.strengthBar}>
                    <Animated.View 
                      style={[
                        styles.strengthFill,
                        {
                          width: strengthAnim.interpolate({
                            inputRange: [0, 5],
                            outputRange: ['0%', '100%']
                          }),
                          backgroundColor: getStrengthColor()
                        }
                      ]} 
                    />
                  </View>
                  <View style={styles.passwordRequirements}>
                    <RequirementItem 
                      valid={password.length >= 8} 
                      text="8+ caractères" 
                    />
                    <RequirementItem 
                      valid={/[A-Z]/.test(password)} 
                      text="Majuscule" 
                    />
                    <RequirementItem 
                      valid={/[a-z]/.test(password)} 
                      text="Minuscule" 
                    />
                    <RequirementItem 
                      valid={/[0-9]/.test(password)} 
                      text="Chiffre" 
                    />
                    <RequirementItem 
                      valid={/[!@#$%^&*(),.?":{}|<>]/.test(password)} 
                      text="Caractère spécial" 
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Confirmation mot de passe */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Confirmer le mot de passe</Text>
              <View style={[
                styles.inputWrapper,
                confirmPassword && (passwordsMatch ? styles.inputValid : styles.inputInvalid)
              ]}>
                <Ionicons 
                  name="shield-checkmark-outline" 
                  size={20} 
                  color={confirmPassword ? (passwordsMatch ? '#10b981' : '#ef4444') : '#64748b'} 
                  style={styles.inputIcon} 
                />
                <TextInput
                  placeholder="Confirmez votre mot de passe"
                  placeholderTextColor="#94a3b8"
                  style={[styles.input, { paddingRight: 50 }]}
                  secureTextEntry={!showConfirmPassword}
                  onChangeText={setConfirmPassword}
                  value={confirmPassword}
                  editable={!loading}
                />
                <TouchableOpacity 
                  style={styles.eyeButton}
                  onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  <Ionicons 
                    name={showConfirmPassword ? "eye-off-outline" : "eye-outline"} 
                    size={20} 
                    color="#64748b" 
                  />
                </TouchableOpacity>
              </View>
              {!passwordsMatch && confirmPassword.length > 0 && (
                <Text style={styles.errorText}>Les mots de passe ne correspondent pas</Text>
              )}
            </View>

            {/* Bouton d'inscription */}
            <TouchableOpacity
              style={[
                styles.registerButton,
                (!isFormValid || loading) && styles.registerButtonDisabled
              ]}
              onPress={handleRegister}
              disabled={!isFormValid || loading}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={(!isFormValid || loading) ? ['#94a3b8', '#64748b'] : ['#4f46e5', '#7c3aed']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.registerButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.registerButtonText}>Créer mon compte</Text>
                    <Ionicons name="rocket-outline" size={20} color="#fff" />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {/* Lien vers login */}
            <View style={styles.loginContainer}>
              <Text style={styles.loginText}>Déjà un compte ?</Text>
              <TouchableOpacity onPress={() => navigation.navigate("Login")}>
                <Text style={styles.loginLink}>Se connecter</Text>
              </TouchableOpacity>
            </View>
          </BlurView>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={styles.footerText}>
              En vous inscrivant, vous acceptez nos conditions d'utilisation
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// Composant pour les exigences du mot de passe
const RequirementItem = ({ valid, text }: { valid: boolean; text: string }) => (
  <View style={styles.requirementItem}>
    <Ionicons 
      name={valid ? "checkmark-circle" : "ellipse-outline"} 
      size={14} 
      color={valid ? '#10b981' : '#cbd5e1'} 
    />
    <Text style={[styles.requirementText, valid && styles.requirementValid]}>
      {text}
    </Text>
  </View>
);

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
    top: -100,
    right: -50,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  decorativeCircle2: {
    position: 'absolute',
    bottom: -50,
    left: -80,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
  },
  decorativeCircle3: {
    position: 'absolute',
    top: '20%',
    left: '10%',
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  backButton: {
    position: 'absolute',
    left: 0,
    top: -20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: 20,
  },
  logoGradient: {
    width: 80,
    height: 80,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#e0e7ff',
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 20,
  },
  formContainer: {
    borderRadius: 32,
    padding: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.15,
    shadowRadius: 40,
    elevation: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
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
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    paddingHorizontal: 16,
    height: 56,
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
    height: '100%',
  },
  eyeButton: {
    padding: 8,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  strengthContainer: {
    marginTop: 12,
  },
  strengthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  strengthLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  strengthValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  strengthBar: {
    height: 6,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 10,
  },
  passwordRequirements: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 12,
    gap: 8,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    width: '48%',
  },
  requirementText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  requirementValid: {
    color: '#10b981',
  },
  registerButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    marginTop: 8,
  },
  registerButtonDisabled: {
    shadowOpacity: 0.1,
  },
  registerButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  registerButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
    gap: 8,
  },
  loginText: {
    color: '#64748b',
    fontSize: 15,
  },
  loginLink: {
    color: '#4f46e5',
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    textAlign: 'center',
  },
});