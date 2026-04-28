import { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Animated,
  StatusBar,
  Dimensions,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../../services/supabase";
import {
  getTotalPaid,
  getCreditStatus,
} from "../../../services/paymentService";

const { width } = Dimensions.get('window');

type Credit = {
  id: string;
  product: string;
  total_amount: number;
  paid: number;
  remaining: number;
  status: string;
  clients?: { fullname: string; phone?: string; avatar_url?: string } | null;
};

export default function PaymentsScreen({ navigation }: any) {
  const [credits, setCredits] = useState<Credit[]>([]);
  const [filteredCredits, setFilteredCredits] = useState<Credit[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<'all' | 'pending' | 'partial' | 'paid'>('all');
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const headerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(headerAnim, { toValue: 1, friction: 8, tension: 40, useNativeDriver: true }),
    ]).start();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      // Ajout de avatar_url
      const { data: creditsData, error } = await supabase
        .from("credits")
        .select("*, clients(fullname, phone, avatar_url)")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const enriched: Credit[] = await Promise.all(
        (creditsData || []).map(async (c: any) => {
          const paid = await getTotalPaid(c.id);
          const total = Number(c.total_amount);
          const remaining = total - paid;
          const status = remaining <= 0 ? 'PAYE' : paid > 0 ? 'PARTIEL' : 'EN_ATTENTE';

          return {
            id: c.id,
            product: c.product,
            total_amount: total,
            paid,
            remaining: remaining > 0 ? remaining : 0,
            status,
            clients: Array.isArray(c.clients) ? c.clients[0] : c.clients,
          };
        })
      );

      setCredits(enriched);
      applyFilters(enriched, search, activeFilter);
    } catch (err) {
      console.log("LOAD ERROR:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFilters = (data: Credit[], searchText: string, filter: string) => {
    let filtered = data;

    if (searchText) {
      filtered = filtered.filter(c => 
        c.product?.toLowerCase().includes(searchText.toLowerCase()) ||
        c.clients?.fullname?.toLowerCase().includes(searchText.toLowerCase())
      );
    }

    if (filter === 'pending') {
      filtered = filtered.filter(c => c.status === 'EN_ATTENTE');
    } else if (filter === 'partial') {
      filtered = filtered.filter(c => c.status === 'PARTIEL');
    } else if (filter === 'paid') {
      filtered = filtered.filter(c => c.status === 'PAYE');
    }

    setFilteredCredits(filtered);
  };

  useEffect(() => {
    applyFilters(credits, search, activeFilter);
  }, [search, activeFilter]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  useEffect(() => {
    const channel = supabase
      .channel("payments-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, loadData)
      .on("postgres_changes", { event: "*", schema: "public", table: "credits" }, loadData)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const totalPending = credits.filter(c => c.status === 'EN_ATTENTE').length;
  const totalPartial = credits.filter(c => c.status === 'PARTIEL').length;
  const totalPaid = credits.filter(c => c.status === 'PAYE').length;
  const totalRemainingAmount = credits.reduce((sum, c) => sum + c.remaining, 0);

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) return `${(amount / 1000000).toFixed(1)}M Gdess`;
    if (amount >= 1000) return `${(amount / 1000).toFixed(0)}k Gdess`;
    return `${amount.toLocaleString()} Gdess`;
  };

  const renderItem = ({ item, index }: { item: Credit; index: number }) => {
    const progress = item.total_amount > 0 ? (item.paid / item.total_amount) * 100 : 0;
    const isFullyPaid = item.status === "PAYE";

    return (
      <CreditCard
        item={item}
        index={index}
        progress={progress}
        isFullyPaid={isFullyPaid}
        formatCurrency={formatCurrency}
        onPress={() => navigation.navigate("CreatePayment", { credit: item })}
      />
    );
  };

  if (loading && !refreshing) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#1E3A5F" />
        <Text style={styles.loadingText}>Chargement des crédits...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <Animated.View
        style={[styles.header, { transform: [{ translateY: headerAnim.interpolate({ inputRange: [0, 1], outputRange: [-100, 0] }) }] }]}>
        <LinearGradient
          colors={['#1E3A5F', '#3B82F6']}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={styles.headerGradient}
        >
          <View style={styles.headerTop}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            
            <Text style={styles.headerTitle}>Paiements</Text>
            
            <TouchableOpacity style={styles.refreshButton} onPress={loadData}>
              <Ionicons name="refresh-outline" size={22} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={styles.quickStats}>
            <View style={styles.quickStat}>
              <Text style={styles.quickStatValue}>{credits.length}</Text>
              <Text style={styles.quickStatLabel}>Total</Text>
            </View>
            <View style={styles.quickStatDivider} />
            <View style={styles.quickStat}>
              <Text style={styles.quickStatValue}>{formatCurrency(totalRemainingAmount)}</Text>
              <Text style={styles.quickStatLabel}>Reste à payer</Text>
            </View>
          </View>

          <View style={styles.searchWrapper}>
            <Ionicons name="search-outline" size={20} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              placeholder="Rechercher un crédit ou un client..."
              placeholderTextColor="#94A3B8"
              value={search}
              onChangeText={setSearch}
              style={styles.searchInput}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch("")}>
                <Ionicons name="close-circle" size={20} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.filterContainer}>
            <FilterChip label="Tous" count={credits.length} active={activeFilter === 'all'} onPress={() => setActiveFilter('all')} color="#F59E0B" />
            <FilterChip label="En attente" count={totalPending} active={activeFilter === 'pending'} onPress={() => setActiveFilter('pending')} color="#EF4444" />
            <FilterChip label="Partiels" count={totalPartial} active={activeFilter === 'partial'} onPress={() => setActiveFilter('partial')} color="#F59E0B" />
            <FilterChip label="Payés" count={totalPaid} active={activeFilter === 'paid'} onPress={() => setActiveFilter('paid')} color="#10B981" />
          </View>
        </LinearGradient>
      </Animated.View>

      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <FlatList
          data={filteredCredits}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#F59E0B']} tintColor="#F59E0B" />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="cash-outline" size={64} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>{search ? 'Aucun résultat' : 'Aucun crédit'}</Text>
              <Text style={styles.emptyText}>{search ? 'Aucun crédit ne correspond à votre recherche' : 'Aucun crédit disponible pour le moment'}</Text>
            </View>
          }
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      </Animated.View>
    </View>
  );
}

// Crédit Card avec photo, charte adaptée
const CreditCard = ({ item, index, progress, isFullyPaid, formatCurrency, onPress }: any) => {
  const slideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: 0, duration: 300, delay: index * 50, useNativeDriver: true }),
      Animated.timing(opacityAnim, { toValue: 1, duration: 300, delay: index * 50, useNativeDriver: true }),
    ]).start();
  }, []);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'PAYE': return { label: 'Payé', bgColor: '#D1FAE5', textColor: '#059669', dotColor: '#10B981' };
      case 'PARTIEL': return { label: 'Partiel', bgColor: '#FEF3C7', textColor: '#D97706', dotColor: '#F59E0B' };
      default: return { label: 'En attente', bgColor: '#FEE2E2', textColor: '#DC2626', dotColor: '#EF4444' };
    }
  };

  const statusConfig = getStatusConfig(item.status);

  return (
    <Animated.View style={{ transform: [{ translateY: slideAnim }], opacity: opacityAnim }}>
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.clientInfo}>
            {item.clients?.avatar_url ? (
              <Image source={{ uri: item.clients.avatar_url }} style={styles.avatarImage} />
            ) : (
              <LinearGradient
                colors={isFullyPaid ? ['#10B981', '#34D399'] : ['#F59E0B', '#F97316']}
                style={styles.avatarGradient}
              >
                <Text style={styles.clientAvatarText}>
                  {item.clients?.fullname?.charAt(0).toUpperCase() || 'C'}
                </Text>
              </LinearGradient>
            )}
            <View style={styles.clientDetails}>
              <Text style={styles.clientName}>{item.clients?.fullname || 'Client inconnu'}</Text>
              <Text style={styles.productName}>{item.product || 'Produit non spécifié'}</Text>
            </View>
          </View>
          
          <View style={[styles.statusBadge, { backgroundColor: statusConfig.bgColor }]}>
            <View style={[styles.statusDot, { backgroundColor: statusConfig.dotColor }]} />
            <Text style={[styles.statusText, { color: statusConfig.textColor }]}>{statusConfig.label}</Text>
          </View>
        </View>

        <View style={styles.amountRow}>
          <View style={styles.amountItem}>
            <Text style={styles.amountLabel}>Total</Text>
            <Text style={styles.amountValue}>{formatCurrency(item.total_amount)}</Text>
          </View>
          <View style={styles.amountItem}>
            <Text style={styles.amountLabel}>Payé</Text>
            <Text style={[styles.amountValue, { color: '#10B981' }]}>{formatCurrency(item.paid)}</Text>
          </View>
          <View style={styles.amountItem}>
            <Text style={styles.amountLabel}>Reste</Text>
            <Text style={[styles.amountValue, { color: item.remaining > 0 ? '#EF4444' : '#10B981' }]}>{formatCurrency(item.remaining)}</Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: isFullyPaid ? '#10B981' : '#F59E0B' }]} />
          </View>
          <Text style={styles.progressText}>{Math.round(progress)}% payé</Text>
        </View>

        <TouchableOpacity
          style={[styles.payButton, isFullyPaid && styles.payButtonDisabled]}
          disabled={isFullyPaid}
          onPress={onPress}
        >
          <LinearGradient
            colors={isFullyPaid ? ['#94A3B8', '#64748B'] : ['#F59E0B', '#F97316']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.payButtonGradient}
          >
            <Ionicons name={isFullyPaid ? "checkmark-circle" : "cash-outline"} size={18} color="#fff" />
            <Text style={styles.payButtonText}>
              {isFullyPaid ? 'Crédit soldé' : 'Effectuer un paiement'}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const FilterChip = ({ label, count, active, onPress, color = '#F59E0B' }: any) => (
  <TouchableOpacity style={[styles.filterChip, active && { backgroundColor: color }]} onPress={onPress} activeOpacity={0.7}>
    <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>{label}</Text>
    <View style={[styles.filterChipBadge, active && styles.filterChipBadgeActive]}>
      <Text style={[styles.filterChipBadgeText, active && styles.filterChipBadgeTextActive]}>{count}</Text>
    </View>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#F3F4F6' },
  loadingText: { marginTop: 12, color: '#6B7280', fontSize: 14 },
  
  header: {
    shadowColor: '#1E3A5F', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8,
  },
  headerGradient: {
    paddingTop: 60, paddingBottom: 20, paddingHorizontal: 20,
    borderBottomLeftRadius: 30, borderBottomRightRadius: 30,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  backButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#FFFFFF' },
  refreshButton: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.15)', justifyContent: 'center', alignItems: 'center' },
  
  quickStats: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 16, padding: 16, marginBottom: 16 },
  quickStat: { flex: 1, alignItems: 'center' },
  quickStatValue: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginBottom: 4 },
  quickStatLabel: { fontSize: 12, color: '#E0E7FF' },
  quickStatDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.2)' },
  
  searchWrapper: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF',
    borderRadius: 16, paddingHorizontal: 16, height: 52, marginBottom: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  searchIcon: { marginRight: 12 },
  searchInput: { flex: 1, fontSize: 16, color: '#374151', height: '100%' },
  
  filterContainer: { flexDirection: 'row', gap: 8 },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, gap: 6,
  },
  filterChipText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  filterChipTextActive: { color: '#FFFFFF' },
  filterChipBadge: { backgroundColor: 'rgba(255,255,255,0.3)', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  filterChipBadgeActive: { backgroundColor: 'rgba(255,255,255,0.3)' },
  filterChipBadgeText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  filterChipBadgeTextActive: { color: '#FFFFFF' },
  
  content: { flex: 1, marginTop: -10 },
  listContent: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 100 },
  
  emptyContainer: { alignItems: 'center', justifyContent: 'center', paddingTop: 80 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: '#374151', marginTop: 16, marginBottom: 8 },
  emptyText: { fontSize: 14, color: '#6B7280', textAlign: 'center' },
  
  card: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
    borderWidth: 1, borderColor: '#E5E7EB',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  clientInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarImage: { width: 48, height: 48, borderRadius: 14, marginRight: 14 },
  avatarGradient: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  clientAvatarText: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  clientDetails: { flex: 1 },
  clientName: { fontSize: 16, fontWeight: '700', color: '#374151', marginBottom: 2 },
  productName: { fontSize: 14, color: '#6B7280' },
  statusBadge: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  statusText: { fontSize: 12, fontWeight: '600' },
  
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 },
  amountItem: { flex: 1 },
  amountLabel: { fontSize: 12, color: '#94A3B8', marginBottom: 4 },
  amountValue: { fontSize: 16, fontWeight: '700', color: '#374151' },
  
  progressContainer: { marginBottom: 16 },
  progressBar: { height: 8, backgroundColor: '#E5E7EB', borderRadius: 10, overflow: 'hidden', marginBottom: 4 },
  progressFill: { height: '100%', borderRadius: 10 },
  progressText: { fontSize: 12, color: '#6B7280', textAlign: 'right' },
  
  payButton: {
    borderRadius: 12, overflow: 'hidden',
    shadowColor: '#F59E0B', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 8, elevation: 4,
  },
  payButtonDisabled: { shadowOpacity: 0.05 },
  payButtonGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8 },
  payButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});