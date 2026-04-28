import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Animated,
  StatusBar,
  Dimensions,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../../services/supabase";
import { getClients } from "../../../services/clientService";
import { getTotalCredits } from "../../../services/creditService";

const { width } = Dimensions.get('window');

type Client = {
  id: string;
  fullname: string;
  is_active: boolean;
  phone?: string;
};

export default function CreateCreditScreen({ navigation, route }: any) {
  const preselectedClientId = route.params?.clientId;
  
  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [showClientPicker, setShowClientPicker] = useState(false);

  const [product, setProduct] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unitPrice, setUnitPrice] = useState("");

  const [currentTotal, setCurrentTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingClients, setLoadingClients] = useState(true);
  
  const [productValid, setProductValid] = useState(false);
  const [quantityValid, setQuantityValid] = useState(false);
  const [unitPriceValid, setUnitPriceValid] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const cardScaleAnim = useRef(new Animated.Value(0.95)).current;

  useEffect(() => {
    loadClients();
    
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      Animated.spring(cardScaleAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    setProductValid(product.trim().length >= 2);
  }, [product]);

  useEffect(() => {
    const qty = Number(quantity);
    setQuantityValid(!isNaN(qty) && qty > 0);
  }, [quantity]);

  useEffect(() => {
    const price = Number(unitPrice);
    setUnitPriceValid(!isNaN(price) && price > 0);
  }, [unitPrice]);

  const loadClients = async () => {
    try {
      setLoadingClients(true);
      const data = await getClients();
      const activeClients = data.filter((c: Client) => c.is_active);
      setClients(activeClients);
      
      if (preselectedClientId) {
        const preselected = activeClients.find((c: Client) => c.id === preselectedClientId);
        if (preselected) setSelectedClient(preselected);
      }
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoadingClients(false);
    }
  };

  const loadClientTotal = async (clientId: string) => {
    try {
      const total = await getTotalCredits(clientId);
      setCurrentTotal(total);
    } catch (error: any) {
      console.log("Erreur chargement total:", error);
    }
  };

  useEffect(() => {
    if (selectedClient) {
      loadClientTotal(selectedClient.id);
    } else {
      setCurrentTotal(0);
    }
  }, [selectedClient]);

  const newAmount = Number(quantity || 0) * Number(unitPrice || 0);
  const futureTotal = currentTotal + newAmount;
  const isLimitExceeded = futureTotal > 100000;
  
  const isFormValid = selectedClient && productValid && quantityValid && unitPriceValid && !isLimitExceeded;

  const handleCreate = async () => {
    if (!selectedClient) {
      return Alert.alert("Erreur", "Veuillez sélectionner un client");
    }
    if (!productValid || !quantityValid || !unitPriceValid) {
      return Alert.alert("Erreur", "Veuillez remplir correctement tous les champs");
    }
    if (isLimitExceeded) {
      return Alert.alert(
        "Limite dépassée",
        `Le total de ${futureTotal.toLocaleString()} Gdess dépasse la limite de 100 000 Gdess`
      );
    }

    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Utilisateur non connecté");

      const totalAmount = Number(quantity) * Number(unitPrice);

      const { error } = await supabase.from("credits").insert([{
        client_id: selectedClient.id,
        product,
        quantity: Number(quantity),
        unit_price: Number(unitPrice),
        total_amount: totalAmount,
        created_by: user.id,
      }]);

      if (error) throw error;

      Alert.alert(
        "✅ Crédit créé",
        `Crédit de ${totalAmount.toLocaleString()} Gdess ajouté pour ${selectedClient.fullname}`,
        [{ text: "OK", onPress: () => navigation.goBack() }]
      );
    } catch (error: any) {
      console.log("CREATE CREDIT ERROR:", error);
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString()} Gdess`;
  };

  const getProgressColor = () => {
    const percentage = (futureTotal / 100000) * 100;
    if (percentage < 50) return '#10B981';
    if (percentage < 80) return '#F59E0B';
    return '#EF4444';
  };

  // Couleur pour la barre de dette actuelle
  const getCurrentDebtColor = () => {
    const perc = (currentTotal / 100000) * 100;
    if (perc < 50) return '#10B981';
    if (perc < 80) return '#F59E0B';
    return '#EF4444';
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
          <Text style={styles.headerTitle}>Nouveau crédit</Text>
          <View style={{ width: 44 }} />
        </View>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.contentInner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          
          {/* Sélection du client */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Client</Text>
            
            {loadingClients ? (
              <View style={styles.loadingPicker}>
                <ActivityIndicator size="small" color="#1E3A5F" />
              </View>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.clientSelector}
                  onPress={() => setShowClientPicker(!showClientPicker)}
                >
                  <View style={styles.clientSelectorContent}>
                    {selectedClient ? (
                      <>
                        <LinearGradient
                          colors={['#F59E0B', '#F97316']}
                          style={styles.clientAvatarSmall}
                        >
                          <Text style={styles.clientAvatarText}>
                            {selectedClient.fullname.charAt(0).toUpperCase()}
                          </Text>
                        </LinearGradient>
                        <View style={styles.clientInfo}>
                          <Text style={styles.clientName}>{selectedClient.fullname}</Text>
                          {selectedClient.phone && (
                            <Text style={styles.clientPhone}>{selectedClient.phone}</Text>
                          )}
                        </View>
                      </>
                    ) : (
                      <>
                        <View style={styles.clientAvatarPlaceholder}>
                          <Ionicons name="person-outline" size={24} color="#94A3B8" />
                        </View>
                        <Text style={styles.clientSelectorPlaceholder}>
                          Sélectionner un client
                        </Text>
                      </>
                    )}
                  </View>
                  <Ionicons name={showClientPicker ? "chevron-up" : "chevron-down"} size={20} color="#6B7280" />
                </TouchableOpacity>

                {showClientPicker && (
                  <Animated.View style={[styles.clientPicker, { transform: [{ scale: cardScaleAnim }] }]}>
                    <ScrollView style={styles.clientList} nestedScrollEnabled>
                      {clients.map((client) => (
                        <TouchableOpacity
                          key={client.id}
                          style={[styles.clientItem, selectedClient?.id === client.id && styles.clientItemSelected]}
                          onPress={() => {
                            setSelectedClient(client);
                            setShowClientPicker(false);
                          }}
                        >
                          <LinearGradient
                            colors={
                              selectedClient?.id === client.id
                                ? ['#F59E0B', '#F97316']
                                : ['#E5E7EB', '#D1D5DB']
                            }
                            style={styles.clientItemAvatar}
                          >
                            <Text style={[styles.clientItemAvatarText, selectedClient?.id === client.id && styles.clientItemAvatarTextSelected]}>
                              {client.fullname.charAt(0).toUpperCase()}
                            </Text>
                          </LinearGradient>
                          <Text style={[styles.clientItemName, selectedClient?.id === client.id && styles.clientItemNameSelected]}>
                            {client.fullname}
                          </Text>
                          {selectedClient?.id === client.id && (
                            <Ionicons name="checkmark-circle" size={20} color="#F59E0B" />
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  </Animated.View>
                )}
              </>
            )}
          </View>

          {/* Résumé de la dette actuelle */}
          {selectedClient && (
            <Animated.View style={[styles.debtCard, { transform: [{ scale: cardScaleAnim }] }]}>
              <View style={styles.debtHeader}>
                <Ionicons name="wallet-outline" size={20} color="#6B7280" />
                <Text style={styles.debtLabel}>Dette actuelle</Text>
              </View>
              <Text style={styles.debtAmount}>{formatCurrency(currentTotal)}</Text>
              
              <View style={styles.limitContainer}>
                <View style={styles.limitHeader}>
                  <Text style={styles.limitLabel}>Progression vers la limite</Text>
                  <Text style={styles.limitPercent}>
                    {Math.round((currentTotal / 100000) * 100)}%
                  </Text>
                </View>
                <View style={styles.limitBar}>
                  <View 
                    style={[
                      styles.limitFill, 
                      { 
                        width: `${Math.min((currentTotal / 100000) * 100, 100)}%`,
                        backgroundColor: getCurrentDebtColor()
                      }
                    ]} 
                  />
                </View>
                <Text style={styles.limitMax}>Limite: 100 000 Gdess</Text>
              </View>
            </Animated.View>
          )}

          {/* Détails du crédit */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Détails du crédit</Text>
            
            <View style={styles.formCard}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Produit</Text>
                <View style={[
                  styles.inputWrapper,
                  product && (productValid ? styles.inputValid : styles.inputInvalid)
                ]}>
                  <Ionicons name="cube-outline" size={20} color="#64748B" style={styles.inputIcon} />
                  <TextInput
                    placeholder="Ex: Ciment, Riz, Matériel..."
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                    value={product}
                    onChangeText={setProduct}
                  />
                  {product && (
                    <Ionicons 
                      name={productValid ? "checkmark-circle" : "alert-circle"} 
                      size={20} 
                      color={productValid ? '#10B981' : '#EF4444'} 
                    />
                  )}
                </View>
              </View>

              <View style={styles.rowInputs}>
                <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
                  <Text style={styles.inputLabel}>Quantité</Text>
                  <View style={[
                    styles.inputWrapper,
                    quantity && (quantityValid ? styles.inputValid : styles.inputInvalid)
                  ]}>
                    <TextInput
                      placeholder="0"
                      placeholderTextColor="#94A3B8"
                      style={styles.input}
                      keyboardType="numeric"
                      value={quantity}
                      onChangeText={setQuantity}
                    />
                  </View>
                </View>

                <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
                  <Text style={styles.inputLabel}>Prix unitaire</Text>
                  <View style={[
                    styles.inputWrapper,
                    unitPrice && (unitPriceValid ? styles.inputValid : styles.inputInvalid)
                  ]}>
                    <TextInput
                      placeholder="0"
                      placeholderTextColor="#94A3B8"
                      style={styles.input}
                      keyboardType="numeric"
                      value={unitPrice}
                      onChangeText={setUnitPrice}
                    />
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Résumé du nouveau crédit */}
          {(quantity || unitPrice) && (
            <Animated.View style={[styles.summaryCard, { transform: [{ scale: cardScaleAnim }] }]}>
              <Text style={styles.summaryTitle}>Résumé</Text>
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Nouveau crédit</Text>
                <Text style={styles.summaryValue}>{formatCurrency(newAmount)}</Text>
              </View>
              
              <View style={styles.summaryDivider} />
              
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Total après crédit</Text>
                <Text style={[styles.summaryValue, styles.totalValue, { color: getProgressColor() }]}>
                  {formatCurrency(futureTotal)}
                </Text>
              </View>

              <View style={styles.totalProgressContainer}>
                <View style={styles.totalProgressBar}>
                  <View 
                    style={[
                      styles.totalProgressFill,
                      { 
                        width: `${Math.min((futureTotal / 100000) * 100, 100)}%`,
                        backgroundColor: getProgressColor()
                      }
                    ]} 
                  />
                </View>
                <View style={styles.totalProgressLabels}>
                  <Text style={styles.totalProgressText}>Actuel: {formatCurrency(currentTotal)}</Text>
                  <Text style={styles.totalProgressText}>Limite: 100 000 Gdess</Text>
                </View>
              </View>

              {isLimitExceeded && (
                <View style={styles.warningBanner}>
                  <Ionicons name="warning" size={20} color="#EF4444" />
                  <Text style={styles.warningText}>
                    Limite de 100 000 Gdess dépassée
                  </Text>
                </View>
              )}
            </Animated.View>
          )}

          {/* Bouton de création avec dégradé accent (orange) */}
          <TouchableOpacity
            style={[styles.createButton, !isFormValid && styles.createButtonDisabled]}
            onPress={handleCreate}
            disabled={!isFormValid || loading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={!isFormValid ? ['#94A3B8', '#64748B'] : ['#F59E0B', '#F97316']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.createButtonGradient}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.createButtonText}>Créer le crédit</Text>
                  <Ionicons name="checkmark-circle" size={20} color="#fff" />
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  header: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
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
  content: {
    flex: 1,
    marginTop: -10,
  },
  contentInner: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 12,
  },
  
  // Sélecteur de client
  loadingPicker: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  clientSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  clientSelectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  clientAvatarSmall: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  clientAvatarText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  clientAvatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  clientPhone: {
    fontSize: 13,
    color: '#6B7280',
  },
  clientSelectorPlaceholder: {
    fontSize: 16,
    color: '#9CA3AF',
  },
  clientPicker: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginTop: 8,
    padding: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
    maxHeight: 300,
  },
  clientList: {
    maxHeight: 280,
  },
  clientItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
  },
  clientItemSelected: {
    backgroundColor: '#FFF7ED', // fond légèrement orangé
  },
  clientItemAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  clientItemAvatarText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  clientItemAvatarTextSelected: {
    color: '#FFFFFF',
  },
  clientItemName: {
    flex: 1,
    fontSize: 15,
    color: '#374151',
  },
  clientItemNameSelected: {
    color: '#F59E0B',
    fontWeight: '600',
  },
  
  // Carte de dette
  debtCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  debtHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  debtLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  debtAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#374151',
    marginBottom: 16,
  },
  limitContainer: {
    marginTop: 8,
  },
  limitHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  limitLabel: {
    fontSize: 13,
    color: '#6B7280',
  },
  limitPercent: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
  },
  limitBar: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 8,
  },
  limitFill: {
    height: '100%',
    borderRadius: 10,
  },
  limitMax: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'right',
  },
  
  // Formulaire
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginLeft: 4,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    height: 52,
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
    height: '100%',
  },
  rowInputs: {
    flexDirection: 'row',
  },
  
  // Résumé
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 16,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 15,
    color: '#6B7280',
  },
  summaryValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  totalValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
  },
  totalProgressContainer: {
    marginTop: 12,
  },
  totalProgressBar: {
    height: 10,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 8,
  },
  totalProgressFill: {
    height: '100%',
    borderRadius: 10,
  },
  totalProgressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  totalProgressText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    marginTop: 16,
    gap: 8,
  },
  warningText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Bouton
  createButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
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
});