import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
  StatusBar,
  Dimensions,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase } from "../../../services/supabase";
import {
  createPayment,
  getTotalPaid,
  canPayCredit,
} from "../../../services/paymentService";

const { width } = Dimensions.get('window');

export default function CreatePaymentScreen({ route, navigation }: any) {
  const credit = route?.params?.credit;

  const [amount, setAmount] = useState("");
  const [paid, setPaid] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [amountValid, setAmountValid] = useState(false);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;

  const isFullyPaid = remaining <= 0;
  const progress = credit?.total_amount > 0 ? (paid / credit.total_amount) * 100 : 0;

  // Préréglages de montants (25%, 50%, 75%, 100%)
  const presets = [
    { label: "25%", value: remaining * 0.25 },
    { label: "50%", value: remaining * 0.5 },
    { label: "75%", value: remaining * 0.75 },
    { label: "100%", value: remaining },
  ];

  useEffect(() => {
    loadStatus();
    
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(headerAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, [credit]);

  useEffect(() => {
    const value = Number(amount);
    setAmountValid(!isNaN(value) && value > 0 && value <= remaining);
  }, [amount, remaining]);

  const loadStatus = async () => {
    if (!credit) return;

    try {
      setLoading(true);
      const res = await canPayCredit(credit);
      setPaid(res.paid);
      setRemaining(res.remaining);
    } catch (error: any) {
      console.log("Erreur chargement statut:", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePresetSelect = (value: number) => {
    setSelectedPreset(value);
    setAmount(Math.round(value).toString());
  };

  const formatCurrency = (value: number) => {
    return `${value.toLocaleString()} Gdes`;
  };

  const formatDate = (date: string) => {
    if (!date) return 'Date inconnue';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePay = async () => {
    const value = Number(amount);

    if (!value || value <= 0) {
      return Alert.alert("Erreur", "Montant invalide");
    }

    if (remaining <= 0) {
      return Alert.alert("Bloqué", "Ce crédit est déjà soldé");
    }

    if (value > remaining) {
      return Alert.alert("Erreur", `Le montant ne peut pas dépasser ${formatCurrency(remaining)}`);
    }

    try {
      setSubmitting(true);
      const newPayment = await createPayment(credit.id, value);

      Alert.alert(
        "✅ Paiement réussi",
        `Paiement de ${formatCurrency(value)} enregistré avec succès.`,
        [
          {
            text: "Voir le reçu",
            onPress: () => generateReceipt(newPayment, value),
          },
          {
            text: "OK",
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const generateReceipt = async (payment: any, paidAmount: number) => {
    try {
      const newRemaining = remaining - paidAmount;
      const newPaid = paid + paidAmount;
      
      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; background: #f8fafc; }
            .header { background: linear-gradient(135deg, #10b981, #059669); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .section-title { color: #1e293b; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
            .info-row { display: flex; margin-bottom: 12px; }
            .info-label { width: 150px; color: #64748b; font-weight: 500; }
            .info-value { color: #1e293b; font-weight: 600; flex: 1; }
            .receipt-box { background: #f0fdf4; border: 2px solid #10b981; border-radius: 12px; padding: 25px; text-align: center; margin: 20px 0; }
            .receipt-amount { font-size: 42px; font-weight: bold; color: #10b981; }
            .receipt-label { color: #64748b; font-size: 14px; margin-top: 5px; }
            .summary-box { background: #f8fafc; border-radius: 12px; padding: 20px; }
            .summary-row { display: flex; justify-content: space-between; padding: 10px 0; }
            .summary-label { color: #64748b; }
            .summary-value { font-weight: 600; color: #1e293b; }
            .footer { text-align: center; margin-top: 40px; color: #94a3b8; font-size: 12px; }
            .success-stamp { color: #10b981; font-size: 18px; font-weight: bold; text-align: center; margin-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🧾 ROLPH APP DE CREDIT</h1>
            <p>Reçu de paiement</p>
          </div>
          
          <div class="card">
            <div class="section-title">📌 Informations du paiement</div>
            <div class="info-row">
              <span class="info-label">N° Paiement</span>
              <span class="info-value">#${payment?.id?.slice(0, 8) || 'N/A'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Date</span>
              <span class="info-value">${formatDate(new Date().toISOString())}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Client</span>
              <span class="info-value">${credit.clients?.fullname || 'Client'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Produit</span>
              <span class="info-value">${credit.product || 'Non spécifié'}</span>
            </div>
          </div>
          
          <div class="card">
            <div class="receipt-box">
              <div class="receipt-amount">${formatCurrency(paidAmount)}</div>
              <div class="receipt-label">Montant payé</div>
            </div>
            
            <div class="success-stamp">✅ PAIEMENT VALIDÉ</div>
          </div>
          
          <div class="card">
            <div class="section-title">📊 Nouvel état du crédit</div>
            <div class="summary-box">
              <div class="summary-row">
                <span class="summary-label">Total crédit</span>
                <span class="summary-value">${formatCurrency(credit.total_amount)}</span>
              </div>
              <div class="summary-row">
                <span class="summary-label">Total payé</span>
                <span class="summary-value" style="color: #10b981;">${formatCurrency(newPaid)}</span>
              </div>
              <div class="summary-row" style="border-top: 1px solid #e2e8f0; margin-top: 10px; padding-top: 15px;">
                <span class="summary-label" style="font-weight: bold;">Reste à payer</span>
                <span class="summary-value" style="font-weight: bold; color: ${newRemaining > 0 ? '#ef4444' : '#10b981'};">${formatCurrency(newRemaining)}</span>
              </div>
            </div>
          </div>
          
          <div class="footer">
            Document généré le ${new Date().toLocaleDateString('fr-FR')} - ROLPH APP DE CREDIT v1.0
          </div>
        </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri);
    } catch (error: any) {
      console.log("Erreur génération reçu:", error);
      Alert.alert("Erreur", "Impossible de générer le reçu");
    }
  };

  // Sécurité
  if (!credit) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
        <Text style={styles.errorText}>Aucun crédit sélectionné</Text>
        <TouchableOpacity style={styles.errorButton} onPress={() => navigation.goBack()}>
          <Text style={styles.errorButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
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
      
      {/* Header */}
      <Animated.View
        style={[
          styles.header,
          {
            transform: [
              {
                translateY: headerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-100, 0],
                }),
              },
            ],
          },
        ]}
      >
        <LinearGradient
          colors={['#4f46e5', '#7c3aed', '#4338ca']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="close" size={24} color="#fff" />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Nouveau paiement</Text>
            
            <View style={{ width: 44 }} />
          </View>
        </LinearGradient>
      </Animated.View>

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
          {/* Alerte crédit soldé */}
          {isFullyPaid && (
            <View style={styles.soldAlert}>
              <Ionicons name="checkmark-circle" size={24} color="#059669" />
              <Text style={styles.soldAlertText}>
                Ce crédit est entièrement remboursé
              </Text>
            </View>
          )}

          {/* Carte Client & Produit */}
          <View style={styles.card}>
            <View style={styles.clientSection}>
              <LinearGradient
                colors={['#4f46e5', '#7c3aed']}
                style={styles.clientAvatar}
              >
                <Text style={styles.clientAvatarText}>
                  {credit.clients?.fullname?.charAt(0).toUpperCase() || 'C'}
                </Text>
              </LinearGradient>
              <View style={styles.clientDetails}>
                <Text style={styles.clientName}>{credit.clients?.fullname || 'Client inconnu'}</Text>
                <Text style={styles.productName}>{credit.product || 'Produit non spécifié'}</Text>
              </View>
            </View>
          </View>

          {/* Résumé financier */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💰 État du crédit</Text>
            
            <View style={styles.financialSummary}>
              <View style={styles.financialItem}>
                <Text style={styles.financialLabel}>Total crédit</Text>
                <Text style={styles.financialValue}>{formatCurrency(credit.total_amount)}</Text>
              </View>
              
              <View style={styles.financialDivider} />
              
              <View style={styles.financialItem}>
                <Text style={styles.financialLabel}>Déjà payé</Text>
                <Text style={[styles.financialValue, { color: '#10b981' }]}>{formatCurrency(paid)}</Text>
              </View>
              
              <View style={styles.financialDivider} />
              
              <View style={styles.financialItem}>
                <Text style={styles.financialLabel}>Reste à payer</Text>
                <Text style={[styles.financialValue, { color: remaining > 0 ? '#ef4444' : '#10b981' }]}>
                  {formatCurrency(remaining)}
                </Text>
              </View>
            </View>

            {/* Barre de progression */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Progression</Text>
                <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
            </View>
          </View>

          {/* Saisie du montant */}
          {!isFullyPaid && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>💵 Montant du paiement</Text>
              
              {/* Préréglages */}
              <View style={styles.presetsContainer}>
                {presets.map((preset, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.presetButton,
                      selectedPreset === preset.value && styles.presetButtonActive
                    ]}
                    onPress={() => handlePresetSelect(preset.value)}
                  >
                    <Text style={[
                      styles.presetLabel,
                      selectedPreset === preset.value && styles.presetLabelActive
                    ]}>
                      {preset.label}
                    </Text>
                    <Text style={[
                      styles.presetValue,
                      selectedPreset === preset.value && styles.presetValueActive
                    ]}>
                      {Math.round(preset.value).toLocaleString()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputSection}>
                <Text style={styles.inputLabel}>Montant (Gdes)</Text>
                <View style={[
                  styles.inputWrapper,
                  amount && (amountValid ? styles.inputValid : styles.inputInvalid)
                ]}>
                  <Ionicons name="cash-outline" size={20} color="#64748b" style={styles.inputIcon} />
                  <TextInput
                    placeholder="0"
                    placeholderTextColor="#94a3b8"
                    style={styles.input}
                    value={amount}
                    onChangeText={(text) => {
                      setAmount(text);
                      setSelectedPreset(null);
                    }}
                    keyboardType="numeric"
                    editable={!isFullyPaid}
                  />
                  <Text style={styles.currencyLabel}>Gdes</Text>
                </View>
                
                {amount && !amountValid && (
                  <Text style={styles.errorText}>
                    {Number(amount) > remaining 
                      ? `Le montant ne peut pas dépasser ${formatCurrency(remaining)}`
                      : "Montant invalide"}
                  </Text>
                )}
              </View>
            </View>
          )}

          {/* Actions */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[
                styles.payButton,
                (!amountValid || isFullyPaid || submitting) && styles.payButtonDisabled
              ]}
              onPress={handlePay}
              disabled={!amountValid || isFullyPaid || submitting}
            >
              <LinearGradient
                colors={(!amountValid || isFullyPaid) ? ['#94a3b8', '#64748b'] : ['#10b981', '#059669']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.payButtonGradient}
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={22} color="#fff" />
                    <Text style={styles.payButtonText}>
                      {isFullyPaid ? 'Crédit remboursé' : 'Valider le paiement'}
                    </Text>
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
    backgroundColor: '#f8fafc',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    marginTop: 4,
    marginLeft: 4,
  },
  errorButton: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 16,
  },
  errorButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  
  // Header
  header: {
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 8,
  },
  headerGradient: {
    paddingTop: 60,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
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
    color: '#fff',
  },
  
  // Content
  content: {
    flex: 1,
    marginTop: -10,
  },
  contentInner: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  
  // Sold Alert
  soldAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#d1fae5',
    padding: 14,
    borderRadius: 16,
    marginBottom: 20,
    gap: 10,
  },
  soldAlertText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#059669',
  },
  
  // Cards
  card: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 16,
  },
  
  // Client Section
  clientSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientAvatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  clientAvatarText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
  },
  clientDetails: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  productName: {
    fontSize: 14,
    color: '#64748b',
  },
  
  // Financial Summary
  financialSummary: {
    marginBottom: 20,
  },
  financialItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  financialLabel: {
    fontSize: 15,
    color: '#64748b',
  },
  financialValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  financialDivider: {
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  
  // Progress
  progressSection: {
    marginTop: 8,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  progressLabel: {
    fontSize: 13,
    color: '#64748b',
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4f46e5',
  },
  progressBar: {
    height: 10,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 10,
  },
  
  // Presets
  presetsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  presetButton: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  presetButtonActive: {
    backgroundColor: '#4f46e5',
  },
  presetLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748b',
    marginBottom: 4,
  },
  presetLabelActive: {
    color: '#fff',
  },
  presetValue: {
    fontSize: 12,
    color: '#94a3b8',
  },
  presetValueActive: {
    color: '#e0e7ff',
  },
  
  // Input
  inputSection: {
    marginTop: 8,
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
    height: 60,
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
    fontSize: 20,
    fontWeight: '600',
    color: '#1e293b',
    height: '100%',
  },
  currencyLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#64748b',
    marginLeft: 8,
  },
  
  // Actions
  actionsContainer: {
    gap: 12,
  },
  payButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  payButtonDisabled: {
    shadowOpacity: 0.1,
  },
  payButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  payButtonText: {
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