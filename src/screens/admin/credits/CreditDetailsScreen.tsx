import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
  Animated,
  StatusBar,
  Dimensions,
  Image, // ← Import pour la photo
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { supabase } from "../../../services/supabase";
import { getPaymentsByCredit, getTotalPaid } from "../../../services/paymentService";

const { width } = Dimensions.get('window');

export default function CreditDetailsScreen({ route, navigation }: any) {
  const credit = route?.params?.credit;
  const [payments, setPayments] = useState<any[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generatingPDF, setGeneratingPDF] = useState(false);
  const [createdByName, setCreatedByName] = useState<string>("Chargement...");
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;

  const remaining = (credit?.total_amount || 0) - totalPaid;
  const isFullyPaid = remaining <= 0;
  const hasPayments = payments.length > 0;
  const progress = credit?.total_amount > 0 ? (totalPaid / credit.total_amount) * 100 : 0;

  useEffect(() => {
    loadData();
    loadCreatorName();
    
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 400, useNativeDriver: true }),
      Animated.spring(headerAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const loadData = async () => {
    if (!credit) return;
    
    try {
      setLoading(true);
      const list = await getPaymentsByCredit(credit.id);
      const total = await getTotalPaid(credit.id);
      setPayments(list || []);
      setTotalPaid(total || 0);
    } catch (error: any) {
      console.log("Erreur chargement:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadCreatorName = async () => {
    if (!credit?.created_by) {
      setCreatedByName("Administrateur");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("users")
        .select("username, email")
        .eq("id", credit.created_by)
        .single();

      if (error) throw error;
      setCreatedByName(data?.username || data?.email || "Administrateur");
    } catch (error) {
      console.log("Erreur récupération créateur:", error);
      setCreatedByName("Administrateur");
    }
  };

  const formatDate = (date: string) => {
    if (!date) return 'Date inconnue';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
      day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const formatShortDate = (date: string) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString('fr-FR');
  };

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString()} Gdess`;
  };

  const generatePaymentPDF = async () => {
    if (!hasPayments) {
      Alert.alert("Information", "Aucun paiement à exporter");
      return;
    }

    try {
      setGeneratingPDF(true);
      
      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; background: #F3F4F6; }
            .header { background: linear-gradient(135deg, #1E3A5F, #3B82F6); color: white; padding: 20px; border-radius: 12px; margin-bottom: 20px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
            .summary { display: flex; justify-content: space-between; margin-bottom: 20px; }
            .summary-item { text-align: center; flex: 1; }
            .summary-value { font-size: 24px; font-weight: bold; margin: 5px 0; }
            .summary-label { color: #6B7280; font-size: 14px; }
            .payment-item { display: flex; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #E5E7EB; }
            .payment-amount { font-weight: bold; color: #10B981; }
            .payment-date { color: #6B7280; font-size: 14px; }
            .progress-bar { background: #E5E7EB; height: 10px; border-radius: 10px; margin: 15px 0; }
            .progress-fill { background: #10B981; height: 10px; border-radius: 10px; }
            .footer { text-align: center; margin-top: 30px; color: #9CA3AF; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🏗️ ROLPH APP DE CREDIT</h1>
            <p>Historique des paiements</p>
          </div>
          
          <div class="card">
            <h2 style="margin-top: 0; color: #374151;">${credit.clients?.fullname || 'Client'}</h2>
            <p style="color: #6B7280; margin-bottom: 20px;">${credit.product || 'Produit'}</p>
            
            <div class="summary">
              <div class="summary-item">
                <div class="summary-value">${formatCurrency(credit.total_amount)}</div>
                <div class="summary-label">Total crédit</div>
              </div>
              <div class="summary-item">
                <div class="summary-value" style="color: #10B981;">${formatCurrency(totalPaid)}</div>
                <div class="summary-label">Total payé</div>
              </div>
              <div class="summary-item">
                <div class="summary-value" style="color: ${remaining > 0 ? '#EF4444' : '#10B981'};">${formatCurrency(remaining)}</div>
                <div class="summary-label">Reste à payer</div>
              </div>
            </div>
            
            <div class="progress-bar">
              <div class="progress-fill" style="width: ${progress}%;"></div>
            </div>
          </div>
          
          <div class="card">
            <h3 style="margin-top: 0; color: #374151;">💰 Liste des paiements</h3>
            ${payments.map((p: any) => `
              <div class="payment-item">
                <span class="payment-amount">+ ${formatCurrency(p.amount)}</span>
                <span class="payment-date">${formatDate(p.created_at)}</span>
              </div>
            `).join('')}
            ${payments.length === 0 ? '<p style="color: #94A3B8; text-align: center;">Aucun paiement enregistré</p>' : ''}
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
      console.log(error);
      Alert.alert("Erreur PDF", error.message);
    } finally {
      setGeneratingPDF(false);
    }
  };

  const generateCreditPDF = async () => {
    try {
      setGeneratingPDF(true);
      
      const html = `
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; padding: 30px; background: #F3F4F6; }
            .header { background: linear-gradient(135deg, #1E3A5F, #3B82F6); color: white; padding: 25px; border-radius: 16px; margin-bottom: 25px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; }
            .header p { margin: 5px 0 0; opacity: 0.9; }
            .card { background: white; border-radius: 16px; padding: 25px; margin-bottom: 25px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
            .section-title { color: #374151; font-size: 18px; font-weight: bold; margin-bottom: 15px; border-bottom: 2px solid #E5E7EB; padding-bottom: 10px; }
            .info-row { display: flex; margin-bottom: 12px; }
            .info-label { width: 150px; color: #6B7280; font-weight: 500; }
            .info-value { color: #374151; font-weight: 600; flex: 1; }
            .total-box { background: #ECFDF5; border: 2px solid #10B981; border-radius: 12px; padding: 20px; text-align: center; margin-top: 20px; }
            .total-amount { font-size: 36px; font-weight: bold; color: #10B981; }
            .total-label { color: #6B7280; font-size: 14px; margin-top: 5px; }
            .signature { margin-top: 50px; }
            .signature-line { border-bottom: 2px solid #CBD5E1; width: 300px; margin: 40px 0 10px; }
            .footer { text-align: center; margin-top: 40px; color: #9CA3AF; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🏗️ ROLPH APP DE CREDIT</h1>
            <p>Fiche de détails de crédit</p>
          </div>
          
          <div class="card">
            <div class="section-title">📌 Informations générales</div>
            <div class="info-row">
              <span class="info-label">Produit</span>
              <span class="info-value">${credit.product || 'Non spécifié'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Client</span>
              <span class="info-value">${credit.clients?.fullname || 'Inconnu'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Créé par</span>
              <span class="info-value">${createdByName}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Date de création</span>
              <span class="info-value">${formatDate(credit.created_at)}</span>
            </div>
          </div>
          
          <div class="card">
            <div class="section-title">💰 Détails financiers</div>
            <div class="info-row">
              <span class="info-label">Quantité</span>
              <span class="info-value">${credit.quantity || 0}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Prix unitaire</span>
              <span class="info-value">${formatCurrency(credit.unit_price || 0)}</span>
            </div>
            
            <div class="total-box">
              <div class="total-amount">${formatCurrency(credit.total_amount)}</div>
              <div class="total-label">Montant total du crédit</div>
            </div>
          </div>
          
          <div class="card">
            <div class="section-title">📊 État du remboursement</div>
            <div class="info-row">
              <span class="info-label">Total payé</span>
              <span class="info-value" style="color: #10B981;">${formatCurrency(totalPaid)}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Reste à payer</span>
              <span class="info-value" style="color: ${remaining > 0 ? '#EF4444' : '#10B981'};">${formatCurrency(remaining)}</span>
            </div>
          </div>
          
          <div class="signature">
            <div class="signature-line"></div>
            <p style="color: #6B7280;">Signature autorisée</p>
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
      console.log(error);
      Alert.alert("Erreur PDF", error.message);
    } finally {
      setGeneratingPDF(false);
    }
  };

  if (!credit) {
    return (
      <View style={styles.center}>
        <Ionicons name="alert-circle-outline" size={64} color="#EF4444" />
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
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Chargement des détails...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <Animated.View
        style={[
          styles.header,
          {
            transform: [{
              translateY: headerAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [-100, 0],
              }),
            }],
          },
        ]}
      >
        <LinearGradient
          colors={['#1E3A5F', '#3B82F6']}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Détails du crédit</Text>
            
            <TouchableOpacity 
              style={styles.headerAction}
              onPress={loadData}
            >
              <Ionicons name="refresh-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </Animated.View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <Animated.View style={[styles.contentInner, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          
          {/* Statut du crédit */}
          <View style={[styles.statusBanner, { backgroundColor: isFullyPaid ? '#D1FAE5' : '#FEF3C7' }]}>
            <Ionicons 
              name={isFullyPaid ? "checkmark-circle" : "time-outline"} 
              size={24} 
              color={isFullyPaid ? '#059669' : '#D97706'} 
            />
            <Text style={[styles.statusBannerText, { color: isFullyPaid ? '#059669' : '#D97706' }]}>
              {isFullyPaid ? 'Crédit entièrement remboursé' : 'Crédit en cours de remboursement'}
            </Text>
          </View>

          {/* Carte Client & Produit (avec photo si disponible) */}
          <View style={styles.card}>
            <View style={styles.clientSection}>
              {/* Avatar : photo si existante, sinon initiale avec dégradé */}
              {credit.clients?.avatar_url ? (
                <Image 
                  source={{ uri: credit.clients.avatar_url }} 
                  style={styles.clientAvatarImage} 
                />
              ) : (
                <LinearGradient
                  colors={['#F59E0B', '#F97316']}
                  style={styles.clientAvatar}
                >
                  <Text style={styles.clientAvatarText}>
                    {credit.clients?.fullname?.charAt(0).toUpperCase() || 'C'}
                  </Text>
                </LinearGradient>
              )}
              <View style={styles.clientDetails}>
                <Text style={styles.clientName}>{credit.clients?.fullname || 'Client inconnu'}</Text>
                <Text style={styles.productName}>{credit.product || 'Produit non spécifié'}</Text>
              </View>
            </View>
          </View>

          {/* Informations générales */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>📌 Informations générales</Text>
            
            <InfoRow icon="person-outline" label="Créé par" value={createdByName} />
            <InfoRow icon="calendar-outline" label="Date" value={formatDate(credit.created_at)} />
            <InfoRow icon="cube-outline" label="Quantité" value={credit.quantity?.toString() || '0'} />
            <InfoRow icon="pricetag-outline" label="Prix unitaire" value={formatCurrency(credit.unit_price || 0)} />
          </View>

          {/* Résumé financier */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💰 Résumé financier</Text>
            
            <View style={styles.financialSummary}>
              <View style={styles.financialItem}>
                <Text style={styles.financialLabel}>Total crédit</Text>
                <Text style={styles.financialValue}>{formatCurrency(credit.total_amount)}</Text>
              </View>
              
              <View style={styles.financialDivider} />
              
              <View style={styles.financialItem}>
                <Text style={styles.financialLabel}>Total payé</Text>
                <Text style={[styles.financialValue, { color: '#10B981' }]}>{formatCurrency(totalPaid)}</Text>
              </View>
              
              <View style={styles.financialDivider} />
              
              <View style={styles.financialItem}>
                <Text style={styles.financialLabel}>Reste à payer</Text>
                <Text style={[styles.financialValue, { color: remaining > 0 ? '#EF4444' : '#10B981' }]}>
                  {formatCurrency(remaining)}
                </Text>
              </View>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Progression du remboursement</Text>
                <Text style={styles.progressPercent}>{Math.round(progress)}%</Text>
              </View>
              <View style={styles.progressBar}>
                <View style={[styles.progressFill, { width: `${progress}%` }]} />
              </View>
            </View>
          </View>

          {/* Historique des paiements */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>💳 Historique des paiements</Text>
            
            {hasPayments ? (
              payments.map((p: any, index: number) => (
                <View key={p.id} style={[styles.paymentItem, index === payments.length - 1 && styles.lastPaymentItem]}>
                  <View style={styles.paymentInfo}>
                    <Ionicons name="cash-outline" size={20} color="#10B981" />
                    <Text style={styles.paymentAmount}>+ {formatCurrency(p.amount)}</Text>
                  </View>
                  <Text style={styles.paymentDate}>{formatShortDate(p.created_at)}</Text>
                </View>
              ))
            ) : (
              <View style={styles.emptyPayments}>
                <Ionicons name="receipt-outline" size={48} color="#CBD5E1" />
                <Text style={styles.emptyPaymentsText}>Aucun paiement enregistré</Text>
              </View>
            )}
          </View>

          {/* Actions */}
          <View style={styles.actionsContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.primaryAction]}
              onPress={generateCreditPDF}
              disabled={generatingPDF}
            >
              <LinearGradient
                colors={['#F59E0B', '#F97316']}
                style={styles.actionGradient}
              >
                {generatingPDF ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Ionicons name="document-text-outline" size={20} color="#fff" />
                    <Text style={styles.actionButtonText}>Fiche de crédit</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.secondaryAction,
                !hasPayments && styles.actionButtonDisabled
              ]}
              onPress={generatePaymentPDF}
              disabled={!hasPayments || generatingPDF}
            >
              <Ionicons name="receipt-outline" size={20} color={hasPayments ? '#F59E0B' : '#9CA3AF'} />
              <Text style={[
                styles.secondaryActionText,
                !hasPayments && styles.secondaryActionTextDisabled
              ]}>
                Historique des paiements
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionButton,
                styles.paymentAction,
                isFullyPaid && styles.actionButtonDisabled
              ]}
              onPress={() => navigation.navigate("CreatePayment", { credit })}
              disabled={isFullyPaid}
            >
              <LinearGradient
                colors={isFullyPaid ? ['#94A3B8', '#64748B'] : ['#10B981', '#34D399']}
                style={styles.actionGradient}
              >
                <Ionicons name="cash-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>
                  {isFullyPaid ? 'Crédit remboursé' : 'Effectuer un paiement'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// Composant InfoRow
const InfoRow = ({ icon, label, value }: any) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <Ionicons name={icon} size={18} color="#6B7280" />
    </View>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#374151',
    marginTop: 16,
    marginBottom: 24,
  },
  errorButton: {
    backgroundColor: '#1E3A5F',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  errorButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  loadingText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 14,
  },
  
  // Header
  header: {
    shadowColor: '#1E3A5F',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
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
    color: '#FFFFFF',
  },
  headerAction: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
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
  
  // Status Banner
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 16,
    marginBottom: 20,
    gap: 10,
  },
  statusBannerText: {
    fontSize: 15,
    fontWeight: '600',
  },
  
  // Cards
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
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
    color: '#374151',
    marginBottom: 16,
  },
  
  // Client Section
  clientSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Avatar image (photo)
  clientAvatarImage: {
    width: 56,
    height: 56,
    borderRadius: 16,
    marginRight: 16,
  },
  // Avatar gradient (fallback)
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
    color: '#FFFFFF',
  },
  clientDetails: {
    flex: 1,
  },
  clientName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 4,
  },
  productName: {
    fontSize: 14,
    color: '#6B7280',
  },
  
  // Info Row
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  infoValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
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
    color: '#6B7280',
  },
  financialValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
  },
  financialDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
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
    color: '#6B7280',
  },
  progressPercent: {
    fontSize: 14,
    fontWeight: '700',
    color: '#F59E0B',
  },
  progressBar: {
    height: 10,
    backgroundColor: '#E5E7EB',
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 10,
  },
  
  // Payments
  paymentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  lastPaymentItem: {
    borderBottomWidth: 0,
  },
  paymentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  paymentDate: {
    fontSize: 14,
    color: '#9CA3AF',
  },
  emptyPayments: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyPaymentsText: {
    marginTop: 12,
    color: '#9CA3AF',
    fontSize: 14,
  },
  
  // Actions
  actionsContainer: {
    gap: 12,
  },
  actionButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  actionButtonDisabled: {
    opacity: 0.6,
  },
  primaryAction: {
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  actionGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryAction: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 10,
  },
  secondaryActionText: {
    color: '#F59E0B',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryActionTextDisabled: {
    color: '#9CA3AF',
  },
  paymentAction: {
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 6,
  },
});