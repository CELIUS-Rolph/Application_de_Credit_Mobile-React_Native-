import { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
  Animated,
  StatusBar,
  Dimensions,
  Linking,
  Image,
} from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../../services/supabase";

const { width } = Dimensions.get('window');

export default function ClientDetailsScreen({ navigation, route }: any) {
  const { clientId } = route.params;
  const [client, setClient] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    loadClientDetails();
    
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
    ]).start();
  }, [clientId]);

  const loadClientDetails = async () => {
    try {
      setLoading(true);
      
      // Charger les informations du client
      const { data: clientData, error: clientError } = await supabase
        .from("clients")
        .select("*")
        .eq("id", clientId)
        .single();

      if (clientError) throw clientError;
      setClient(clientData);

      // Charger les crédits du client
      const { data: creditsData, error: creditsError } = await supabase
        .from("credits")
        .select("*")
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });

      if (creditsError) throw creditsError;

      // Charger les paiements pour ces crédits
      const creditIds = creditsData?.map(c => c.id) || [];
      
      let paymentsData: any[] = [];
      if (creditIds.length > 0) {
        const { data: payments, error: paymentsError } = await supabase
          .from("payments")
          .select("*")
          .in("credit_id", creditIds)
          .order("created_at", { ascending: false });

        if (!paymentsError) {
          paymentsData = payments || [];
        }
      }

      // Calculer les totaux des paiements par crédit
      const paymentsByCredit: Record<string, number> = {};
      paymentsData.forEach(p => {
        if (!paymentsByCredit[p.credit_id]) {
          paymentsByCredit[p.credit_id] = 0;
        }
        paymentsByCredit[p.credit_id] += Number(p.amount || 0);
      });

      // Enrichir les crédits avec les paiements et calculer le reste à payer
      const creditsWithPayments = creditsData?.map(credit => {
        const totalPaid = paymentsByCredit[credit.id] || 0;
        const remaining = Number(credit.total_amount || 0) - totalPaid;
        
        return {
          ...credit,
          payments: paymentsData.filter(p => p.credit_id === credit.id),
          total_amount: Number(credit.total_amount || 0),
          totalPaid,
          remaining: remaining > 0 ? remaining : 0
        };
      }) || [];

      // Calculer les statistiques globales
      const totalCredits = creditsWithPayments.reduce((sum, c) => sum + c.total_amount, 0);
      const totalPaid = creditsWithPayments.reduce((sum, c) => sum + c.totalPaid, 0);
      const totalRemaining = creditsWithPayments.reduce((sum, c) => sum + c.remaining, 0);
      
      const activeCredits = creditsWithPayments.filter(c => 
        c.status === 'active' || c.status === 'en_cours' || c.is_active === true
      ).length;
      
      const completedCredits = creditsWithPayments.filter(c => 
        c.status === 'completed' || c.status === 'paid' || c.status === 'termine' || c.remaining === 0
      ).length;

      // Derniers paiements
      const recentPayments = paymentsData
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5);

      setStats({
        totalCredits,
        totalPaid,
        totalRemaining,
        activeCredits,
        completedCredits,
        totalCreditsCount: creditsData?.length || 0,
        recentPayments,
        credits: creditsWithPayments
      });

    } catch (error: any) {
      console.error("Erreur détails client:", error);
      Alert.alert("Erreur", "Impossible de charger les détails du client");
    } finally {
      setLoading(false);
    }
  };

  const handleCall = () => {
    if (client?.phone) {
      Linking.openURL(`tel:${client.phone}`);
    }
  };

  const handleEmail = () => {
    if (client?.email) {
      Linking.openURL(`mailto:${client.email}`);
    }
  };

  const formatDate = (date: string) => {
    if (!date) return 'Date inconnue';
    return new Date(date).toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return `${amount.toLocaleString()} Gdes`;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>Chargement des détails...</Text>
      </View>
    );
  }

  if (!client) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#ef4444" />
        <Text style={styles.errorText}>Client introuvable</Text>
        <TouchableOpacity 
          style={styles.errorButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.errorButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      {/* Header avec dégradé */}
      <LinearGradient
        colors={['#4f46e5', '#7c3aed', '#4338ca']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.editButton}
            onPress={() => navigation.navigate("EditClient", { clientId })}
          >
            <Ionicons name="pencil" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        <View style={styles.profileSection}>
          {client.avatar_url ? (
            <Image source={{ uri: client.avatar_url }} style={styles.avatarLargeImage} />
          ) : (
            <LinearGradient
              colors={['#fff', '#e0e7ff']}
              style={styles.avatarLarge}
            >
              <Text style={styles.avatarLargeText}>
                {client.fullname?.charAt(0).toUpperCase() || 'C'}
              </Text>
            </LinearGradient>
          )}
          
          <Text style={styles.clientNameLarge}>{client.fullname}</Text>
          
          <View style={[
            styles.statusBadge,
            { backgroundColor: client.is_active ? '#10b981' : '#ef4444' }
          ]}>
            <View style={styles.statusDotLarge} />
            <Text style={styles.statusText}>
              {client.is_active ? 'Actif' : 'Inactif'}
            </Text>
          </View>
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
          {/* Actions rapides */}
          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.actionButton} onPress={handleCall}>
              <LinearGradient
                colors={['#10b981', '#059669']}
                style={styles.actionGradient}
              >
                <Ionicons name="call" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.actionText}>Appeler</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionButton} onPress={handleEmail}>
              <LinearGradient
                colors={['#3b82f6', '#2563eb']}
                style={styles.actionGradient}
              >
                <Ionicons name="mail" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.actionText}>Email</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate("CreateCredit", { clientId })}
            >
              <LinearGradient
                colors={['#f59e0b', '#d97706']}
                style={styles.actionGradient}
              >
                <Ionicons name="add-circle" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.actionText}>Crédit</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionButton}
              onPress={() => navigation.navigate("CreatePayment", { clientId })}
            >
              <LinearGradient
                colors={['#8b5cf6', '#7c3aed']}
                style={styles.actionGradient}
              >
                <Ionicons name="cash" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.actionText}>Paiement</Text>
            </TouchableOpacity>
          </View>

          {/* Informations de contact */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Informations de contact</Text>
            <View style={styles.infoCard}>
              <InfoRow 
                icon="call-outline" 
                label="Téléphone" 
                value={client.phone || 'Non renseigné'} 
              />
              <InfoRow 
                icon="mail-outline" 
                label="Email" 
                value={client.email || 'Non renseigné'} 
              />
              <InfoRow 
                icon="location-outline" 
                label="Adresse" 
                value={client.address || 'Non renseignée'} 
              />
              <InfoRow 
                icon="calendar-outline" 
                label="Client depuis" 
                value={formatDate(client.created_at)} 
              />
            </View>
          </View>

          {/* Statistiques financières */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Aperçu financier</Text>
            <View style={styles.statsGrid}>
              <StatCard
                icon="wallet-outline"
                label="Total crédits"
                value={formatCurrency(stats?.totalCredits || 0)}
                color="#3b82f6"
              />
              <StatCard
                icon="checkmark-circle-outline"
                label="Total payé"
                value={formatCurrency(stats?.totalPaid || 0)}
                color="#10b981"
              />
              <StatCard
                icon="time-outline"
                label="Reste à payer"
                value={formatCurrency(stats?.totalRemaining || 0)}
                color="#f59e0b"
              />
              <StatCard
                icon="stats-chart-outline"
                label="Crédits actifs"
                value={stats?.activeCredits || 0}
                color="#8b5cf6"
              />
            </View>
          </View>

          {/* Crédits récents */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Crédits récents</Text>
              <TouchableOpacity onPress={() => navigation.navigate("ClientCredits", { clientId })}>
                <Text style={styles.seeAllLink}>Voir tout</Text>
              </TouchableOpacity>
            </View>
            
            {!stats?.credits || stats.credits.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="document-outline" size={48} color="#cbd5e1" />
                <Text style={styles.emptyStateText}>Aucun crédit enregistré</Text>
              </View>
            ) : (
              stats.credits.slice(0, 3).map((credit: any) => (
                <CreditCard key={credit.id} credit={credit} />
              ))
            )}
          </View>

          {/* Derniers paiements */}
          <View style={[styles.section, styles.lastSection]}>
            <Text style={styles.sectionTitle}>Derniers paiements</Text>
            
            {!stats?.recentPayments || stats.recentPayments.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="cash-outline" size={48} color="#cbd5e1" />
                <Text style={styles.emptyStateText}>Aucun paiement enregistré</Text>
              </View>
            ) : (
              stats.recentPayments.map((payment: any, index: number) => (
                <PaymentCard key={index} payment={payment} />
              ))
            )}
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

// Composants auxiliaires
const InfoRow = ({ icon, label, value }: any) => (
  <View style={styles.infoRow}>
    <View style={styles.infoIcon}>
      <Ionicons name={icon} size={20} color="#64748b" />
    </View>
    <View style={styles.infoContent}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  </View>
);

const StatCard = ({ icon, label, value, color }: any) => (
  <View style={[styles.statCard, { borderLeftColor: color }]}>
    <Ionicons name={icon} size={22} color={color} />
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const CreditCard = ({ credit }: any) => {
  const amount = credit.total_amount || 0;
  const paid = credit.totalPaid || 0;
  const remaining = credit.remaining || 0;
  const progress = amount > 0 ? (paid / amount) * 100 : 0;

  const getStatusLabel = (status: string, isActive: boolean) => {
    if (!isActive) return 'Inactif';
    if (remaining === 0) return 'Terminé';
    
    const statusLower = status?.toLowerCase() || '';
    if (statusLower === 'active' || statusLower === 'en_cours') return 'En cours';
    if (statusLower === 'completed' || statusLower === 'paid' || statusLower === 'termine') return 'Terminé';
    
    return 'En cours';
  };

  const getStatusColor = (status: string, isActive: boolean, remaining: number) => {
    if (!isActive) return { bg: '#f1f5f9', text: '#64748b' };
    if (remaining === 0) return { bg: '#d1fae5', text: '#059669' };
    return { bg: '#fef3c7', text: '#d97706' };
  };

  const statusColors = getStatusColor(credit.status, credit.is_active, credit.remaining);

  return (
    <View style={styles.creditCard}>
      <View style={styles.creditHeader}>
        <View>
          <Text style={styles.creditAmount}>{amount.toLocaleString()} Gdes</Text>
          <Text style={styles.creditDate}>
            {credit.created_at ? new Date(credit.created_at).toLocaleDateString('fr-FR') : 'Date inconnue'}
          </Text>
        </View>
        <View style={[styles.creditStatus, { backgroundColor: statusColors.bg }]}>
          <Text style={[styles.creditStatusText, { color: statusColors.text }]}>
            {getStatusLabel(credit.status, credit.is_active)}
          </Text>
        </View>
      </View>
      
      <View style={styles.creditDetails}>
        <View style={styles.creditDetailRow}>
          <Ionicons name="cube-outline" size={14} color="#64748b" />
          <Text style={styles.creditDetailText}>
            {credit.product || 'Produit non spécifié'} 
            {credit.quantity ? ` × ${credit.quantity}` : ''}
          </Text>
        </View>
        {credit.unit_price && (
          <View style={styles.creditDetailRow}>
            <Ionicons name="pricetag-outline" size={14} color="#64748b" />
            <Text style={styles.creditDetailText}>
              Prix unitaire: {Number(credit.unit_price).toLocaleString()} Gdes
            </Text>
          </View>
        )}
      </View>
      
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
        <View style={styles.progressDetails}>
          <Text style={styles.progressText}>
            Payé: {paid.toLocaleString()} Gdes
          </Text>
          <Text style={styles.progressText}>
            Reste: {remaining.toLocaleString()} Gdes
          </Text>
        </View>
      </View>
    </View>
  );
};

const PaymentCard = ({ payment }: any) => {
  return (
    <View style={styles.paymentCard}>
      <View style={styles.paymentIcon}>
        <Ionicons name="cash" size={20} color="#10b981" />
      </View>
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentAmount}>{Number(payment.amount).toLocaleString()} Gdes</Text>
        <Text style={styles.paymentDate}>
          {payment.created_at ? new Date(payment.created_at).toLocaleDateString('fr-FR') : 'Date inconnue'}
        </Text>
        {payment.note && (
          <Text style={styles.paymentNote} numberOfLines={1}>{payment.note}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 20,
  },
  errorText: {
    fontSize: 18,
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 24,
  },
  errorButton: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  errorButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 30,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileSection: {
    alignItems: 'center',
  },
  avatarLargeImage: {
    width: 100,
    height: 100,
    borderRadius: 30,
    marginBottom: 16,
    borderWidth: 2,
    borderColor: '#fff',
  },
  avatarLarge: {
    width: 100,
    height: 100,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  avatarLargeText: {
    fontSize: 44,
    fontWeight: '700',
    color: '#4f46e5',
  },
  clientNameLarge: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDotLarge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
    marginRight: 6,
  },
  statusText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 14,
  },
  content: {
    flex: 1,
    marginTop: -20,
  },
  contentInner: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 40,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  actionButton: {
    alignItems: 'center',
  },
  actionGradient: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748b',
  },
  section: {
    marginBottom: 24,
  },
  lastSection: {
    marginBottom: 0,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 12,
  },
  seeAllLink: {
    color: '#4f46e5',
    fontWeight: '600',
    fontSize: 14,
  },
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1e293b',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748b',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    backgroundColor: '#fff',
    borderRadius: 20,
  },
  emptyStateText: {
    marginTop: 12,
    color: '#94a3b8',
    fontSize: 14,
  },
  creditCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  creditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  creditAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  creditDate: {
    fontSize: 12,
    color: '#94a3b8',
  },
  creditStatus: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  creditStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  creditDetails: {
    backgroundColor: '#f8fafc',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  creditDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  creditDetailText: {
    fontSize: 13,
    color: '#475569',
  },
  progressContainer: {
    marginTop: 4,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10b981',
    borderRadius: 10,
  },
  progressDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressText: {
    fontSize: 12,
    color: '#64748b',
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  paymentIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ecfdf5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentAmount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  paymentDate: {
    fontSize: 12,
    color: '#94a3b8',
  },
  paymentNote: {
    fontSize: 12,
    color: '#94a3b8',
    fontStyle: 'italic',
    marginTop: 4,
  },
});