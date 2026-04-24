import { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Animated,
  RefreshControl,
  StatusBar,
  Dimensions,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../../services/supabase";

const { width } = Dimensions.get('window');

export default function CreditsScreen({ navigation }: any) {
  const [credits, setCredits] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'completed'>('all');
  
  // Animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;

  // Animation d'entrée
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.spring(headerAnim, {
        toValue: 1,
        friction: 8,
        tension: 40,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Chargement des crédits
  const loadCredits = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from("credits")
        .select(`
          *,
          clients(fullname, phone, is_active)
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Calculer le montant payé et restant pour chaque crédit
      const creditsWithPayments = await Promise.all(
        (data || []).map(async (credit) => {
          const { data: payments } = await supabase
            .from("payments")
            .select("amount")
            .eq("credit_id", credit.id);
          
          const totalPaid = payments?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;
          const remaining = Number(credit.total_amount) - totalPaid;
          
          return {
            ...credit,
            totalPaid,
            remaining: remaining > 0 ? remaining : 0,
            status: remaining <= 0 ? 'completed' : credit.status || 'active'
          };
        })
      );

      // Anti-doublon
      const unique = Array.from(
        new Map(creditsWithPayments.map((item) => [item.id, item])).values()
      );

      setCredits(unique);
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Refresh au focus
  useFocusEffect(
    useCallback(() => {
      loadCredits();
    }, [])
  );

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("credits-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "credits" },
        () => {
          loadCredits();
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "payments" },
        () => {
          loadCredits();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Pull to refresh
  const onRefresh = () => {
    setRefreshing(true);
    loadCredits();
  };

  // Statistiques
  const activeCredits = credits.filter(c => c.status === 'active' && c.remaining > 0).length;
  const completedCredits = credits.filter(c => c.status === 'completed' || c.remaining <= 0).length;
  const totalAmount = credits.reduce((sum, c) => sum + Number(c.total_amount || 0), 0);
  const totalRemaining = credits.reduce((sum, c) => sum + (c.remaining || 0), 0);

  // Filtrage
  const filteredCredits = credits.filter((c) => {
    const matchesSearch = 
      c.product?.toLowerCase().includes(search.toLowerCase()) ||
      c.clients?.fullname?.toLowerCase().includes(search.toLowerCase());
    
    if (activeFilter === 'active') return matchesSearch && c.remaining > 0;
    if (activeFilter === 'completed') return matchesSearch && c.remaining <= 0;
    return matchesSearch;
  });

  // Rendu d'un crédit
  const renderCredit = ({ item, index }: { item: any; index: number }) => {
    const progress = item.total_amount > 0 
      ? ((item.totalPaid || 0) / item.total_amount) * 100 
      : 0;
    
    const isCompleted = item.remaining <= 0;

    return (
      <CreditCard
        item={item}
        index={index}
        progress={progress}
        isCompleted={isCompleted}
        onPress={() => navigation.navigate("CreditDetails", { credit: item })}
      />
    );
  };

  return (
    <View style={styles.container}>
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
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerTitle}>Crédits</Text>
              <Text style={styles.headerSubtitle}>
                {credits.length} crédit{credits.length > 1 ? 's' : ''} en cours
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => navigation.navigate("CreateCredit")}
            >
              <LinearGradient
                colors={['#fff', '#f3f4f6']}
                style={styles.addButtonGradient}
              >
                <Ionicons name="add" size={24} color="#4f46e5" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Statistiques rapides */}
          <View style={styles.quickStats}>
            <View style={styles.quickStat}>
              <Text style={styles.quickStatValue}>{formatAmount(totalAmount)}</Text>
              <Text style={styles.quickStatLabel}>Total crédits</Text>
            </View>
            <View style={styles.quickStatDivider} />
            <View style={styles.quickStat}>
              <Text style={styles.quickStatValue}>{formatAmount(totalRemaining)}</Text>
              <Text style={styles.quickStatLabel}>Reste à payer</Text>
            </View>
          </View>

          {/* Barre de recherche */}
          <View style={styles.searchWrapper}>
            <Ionicons name="search-outline" size={20} color="#94a3b8" style={styles.searchIcon} />
            <TextInput
              placeholder="Rechercher un crédit ou un client..."
              placeholderTextColor="#94a3b8"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={20} color="#94a3b8" />
              </TouchableOpacity>
            )}
          </View>

          {/* Filtres */}
          <View style={styles.filterContainer}>
            <FilterChip
              label="Tous"
              count={credits.length}
              active={activeFilter === 'all'}
              onPress={() => setActiveFilter('all')}
            />
            <FilterChip
              label="En cours"
              count={activeCredits}
              active={activeFilter === 'active'}
              onPress={() => setActiveFilter('active')}
              color="#f59e0b"
            />
            <FilterChip
              label="Terminés"
              count={completedCredits}
              active={activeFilter === 'completed'}
              onPress={() => setActiveFilter('completed')}
              color="#10b981"
            />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Liste des crédits */}
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4f46e5" />
            <Text style={styles.loadingText}>Chargement des crédits...</Text>
          </View>
        ) : (
          <FlatList
            data={filteredCredits}
            keyExtractor={(item) => item.id}
            renderItem={renderCredit}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
                colors={['#4f46e5']}
                tintColor="#4f46e5"
              />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="document-outline" size={64} color="#cbd5e1" />
                <Text style={styles.emptyTitle}>
                  {search ? 'Aucun résultat' : 'Aucun crédit'}
                </Text>
                <Text style={styles.emptyText}>
                  {search 
                    ? 'Aucun crédit ne correspond à votre recherche'
                    : 'Commencez par ajouter votre premier crédit'}
                </Text>
                {!search && (
                  <TouchableOpacity
                    style={styles.emptyButton}
                    onPress={() => navigation.navigate("CreateCredit")}
                  >
                    <Text style={styles.emptyButtonText}>Ajouter un crédit</Text>
                  </TouchableOpacity>
                )}
              </View>
            }
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Animated.View>
    </View>
  );
}

// Composant CreditCard avec animation
const CreditCard = ({ item, index, progress, isCompleted, onPress }: any) => {
  const slideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        delay: index * 50,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 300,
        delay: index * 50,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{
        transform: [{ translateY: slideAnim }],
        opacity: opacityAnim,
      }}
    >
      <TouchableOpacity
        style={styles.creditCard}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.creditHeader}>
          <View style={styles.clientInfo}>
            <LinearGradient
              colors={isCompleted ? ['#10b981', '#059669'] : ['#4f46e5', '#7c3aed']}
              style={styles.clientAvatar}
            >
              <Text style={styles.clientAvatarText}>
                {item.clients?.fullname?.charAt(0).toUpperCase() || 'C'}
              </Text>
            </LinearGradient>
            <View style={styles.clientDetails}>
              <Text style={styles.clientName}>{item.clients?.fullname || 'Client inconnu'}</Text>
              <Text style={styles.productName}>{item.product || 'Produit non spécifié'}</Text>
            </View>
          </View>
          
          <View style={[
            styles.statusBadge,
            { backgroundColor: isCompleted ? '#d1fae5' : '#fef3c7' }
          ]}>
            <View style={[
              styles.statusDot,
              { backgroundColor: isCompleted ? '#10b981' : '#f59e0b' }
            ]} />
            <Text style={[
              styles.statusText,
              { color: isCompleted ? '#059669' : '#d97706' }
            ]}>
              {isCompleted ? 'Terminé' : 'En cours'}
            </Text>
          </View>
        </View>

        <View style={styles.creditDetails}>
          <View style={styles.amountRow}>
            <View style={styles.amountItem}>
              <Text style={styles.amountLabel}>Montant total</Text>
              <Text style={styles.amountValue}>
                {formatAmount(item.total_amount)}
              </Text>
            </View>
            <View style={styles.amountItem}>
              <Text style={styles.amountLabel}>Reste à payer</Text>
              <Text style={[
                styles.amountValue,
                { color: isCompleted ? '#10b981' : '#ef4444' }
              ]}>
                {formatAmount(item.remaining)}
              </Text>
            </View>
          </View>

          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <View 
                style={[
                  styles.progressFill,
                  { 
                    width: `${progress}%`,
                    backgroundColor: isCompleted ? '#10b981' : '#4f46e5'
                  }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              {Math.round(progress)}% payé
            </Text>
          </View>

          <View style={styles.creditFooter}>
            <View style={styles.creditMeta}>
              <Ionicons name="calendar-outline" size={14} color="#94a3b8" />
              <Text style={styles.creditMetaText}>
                {item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : 'Date inconnue'}
              </Text>
            </View>
            {item.quantity && (
              <View style={styles.creditMeta}>
                <Ionicons name="cube-outline" size={14} color="#94a3b8" />
                <Text style={styles.creditMetaText}>
                  Qté: {item.quantity}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// Composant FilterChip
const FilterChip = ({ label, count, active, onPress, color = '#4f46e5' }: any) => (
  <TouchableOpacity
    style={[
      styles.filterChip,
      active && { backgroundColor: color }
    ]}
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[
      styles.filterChipText,
      active && styles.filterChipTextActive
    ]}>
      {label}
    </Text>
    <View style={[
      styles.filterChipBadge,
      active && styles.filterChipBadgeActive
    ]}>
      <Text style={[
        styles.filterChipBadgeText,
        active && styles.filterChipBadgeTextActive
      ]}>
        {count}
      </Text>
    </View>
  </TouchableOpacity>
);

// Utilitaire de formatage
const formatAmount = (amount: number) => {
  if (amount >= 1000000) {
    return `${(amount / 1000000).toFixed(1)}M Gdes`;
  }
  if (amount >= 1000) {
    return `${(amount / 1000).toFixed(0)}k Gdes`;
  }
  return `${amount.toLocaleString()} Gdes`;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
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
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#e0e7ff',
    marginTop: 2,
  },
  addButton: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  addButtonGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quickStats: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  quickStat: {
    flex: 1,
    alignItems: 'center',
  },
  quickStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  quickStatLabel: {
    fontSize: 12,
    color: '#e0e7ff',
  },
  quickStatDivider: {
    width: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1e293b',
    height: '100%',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterChipBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  filterChipBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  filterChipBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  filterChipBadgeTextActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
    marginTop: -10,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 100,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  creditCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#f1f5f9',
  },
  creditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  clientInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  clientAvatar: {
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
    color: '#fff',
  },
  clientDetails: {
    flex: 1,
  },
  clientName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 2,
  },
  productName: {
    fontSize: 14,
    color: '#64748b',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  creditDetails: {
    marginTop: 4,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  amountItem: {
    flex: 1,
  },
  amountLabel: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 4,
  },
  amountValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
  },
  progressText: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'right',
  },
  creditFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  creditMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  creditMetaText: {
    fontSize: 12,
    color: '#94a3b8',
  },
});