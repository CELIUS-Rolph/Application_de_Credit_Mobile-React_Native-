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
  Dimensions,
  StatusBar,
  Image,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "../../../services/supabase";
import {
  getClients,
  toggleClientStatus,
} from "../../../services/clientService";

const { width } = Dimensions.get('window');

export default function ClientsScreen({ navigation }: any) {
  const [clients, setClients] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'active' | 'inactive'>('all');
  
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

  // Chargement des clients
  const loadClients = async () => {
    try {
      setLoading(true);
      const data = await getClients();
      setClients(data || []);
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
      loadClients();
    }, [])
  );

  // Realtime
  useEffect(() => {
    const channel = supabase
      .channel("clients-realtime")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "clients" },
        (payload) => {
          setClients((prev) =>
            prev.map((c) =>
              c.id === payload.new.id ? { ...c, ...payload.new } : c
            )
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "clients" },
        () => {
          loadClients();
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
    loadClients();
  };

  // Filtrage combiné
  const filtered = clients.filter((c) => {
    const matchesSearch = c.fullname?.toLowerCase().includes(search.toLowerCase()) ||
                         c.phone?.includes(search);
    
    if (activeFilter === 'active') return matchesSearch && c.is_active;
    if (activeFilter === 'inactive') return matchesSearch && !c.is_active;
    return matchesSearch;
  });

  // Statistiques
  const activeCount = clients.filter(c => c.is_active).length;
  const inactiveCount = clients.filter(c => !c.is_active).length;

  // Toggle statut
  const handleToggle = async (id: string, currentStatus: boolean) => {
    try {
      setClients((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, is_active: !currentStatus } : c
        )
      );

      await toggleClientStatus(id, !currentStatus);
    } catch (error: any) {
      Alert.alert("Erreur", error.message);
      loadClients();
    }
  };

  // Navigation vers détails
  const handleClientPress = (client: any) => {
    navigation.navigate("ClientDetails", { clientId: client.id });
  };

  // Rendu d'un client (utilise un composant séparé pour les hooks)
  const renderClient = ({ item, index }: { item: any; index: number }) => (
    <ClientCard
      item={item}
      index={index}
      onPress={() => handleClientPress(item)}
      onToggle={() => handleToggle(item.id, item.is_active)}
    />
  );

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
              {/* <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                <Ionicons name="arrow-back" size={24} color="#fff" />
                </TouchableOpacity> */}
                
              <Text style={styles.headerTitle}>Clients</Text>
              <Text style={styles.headerSubtitle}>
                {clients.length} client{clients.length > 1 ? 's' : ''} enregistré{clients.length > 1 ? 's' : ''}
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => navigation.navigate("CreateClient")}
            >
              <LinearGradient
                colors={['#fff', '#f3f4f6']}
                style={styles.addButtonGradient}
              >
                <Ionicons name="add" size={24} color="#4f46e5" />
              </LinearGradient>
            </TouchableOpacity>
          </View>

          {/* Barre de recherche */}
          <View style={styles.searchWrapper}>
            <Ionicons name="search-outline" size={20} color="#94a3b8" style={styles.searchIcon} />
            <TextInput
              placeholder="Rechercher un client..."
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
              count={clients.length}
              active={activeFilter === 'all'}
              onPress={() => setActiveFilter('all')}
            />
            <FilterChip
              label="Actifs"
              count={activeCount}
              active={activeFilter === 'active'}
              onPress={() => setActiveFilter('active')}
              color="#10b981"
            />
            <FilterChip
              label="Inactifs"
              count={inactiveCount}
              active={activeFilter === 'inactive'}
              onPress={() => setActiveFilter('inactive')}
              color="#ef4444"
            />
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Liste des clients */}
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#4f46e5" />
            <Text style={styles.loadingText}>Chargement des clients...</Text>
          </View>
        ) : (
          <FlatList
            data={filtered}
            keyExtractor={(item) => item.id}
            renderItem={renderClient}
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
                <Ionicons name="people-outline" size={64} color="#cbd5e1" />
                <Text style={styles.emptyTitle}>
                  {search ? 'Aucun résultat' : 'Aucun client'}
                </Text>
                <Text style={styles.emptyText}>
                  {search 
                    ? 'Aucun client ne correspond à votre recherche'
                    : 'Commencez par ajouter votre premier client'}
                </Text>
                {!search && (
                  <TouchableOpacity
                    style={styles.emptyButton}
                    onPress={() => navigation.navigate("CreateClient")}
                  >
                    <Text style={styles.emptyButtonText}>Ajouter un client</Text>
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

// Composant séparé pour la carte client (corrige l'erreur des hooks)
const ClientCard = ({ item, index, onPress, onToggle }: any) => {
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
        style={styles.clientCard}
        onPress={onPress}
        activeOpacity={0.7}
      >
        <View style={styles.clientHeader}>
          <View style={styles.clientAvatar}>
            {item.avatar_url ? (
              <Image source={{ uri: item.avatar_url }} style={styles.avatarImage} />
            ) : (
              <LinearGradient
                colors={item.is_active ? ['#10b981', '#059669'] : ['#94a3b8', '#64748b']}
                style={styles.avatarGradient}
              >
                <Text style={styles.avatarText}>
                  {item.fullname?.charAt(0).toUpperCase() || 'C'}
                </Text>
              </LinearGradient>
            )}
            <View style={[
              styles.statusDot,
              { backgroundColor: item.is_active ? '#10b981' : '#ef4444' }
            ]} />
          </View>

          <View style={styles.clientInfo}>
            <Text style={styles.clientName}>{item.fullname}</Text>
            <View style={styles.clientMeta}>
              <Ionicons name="call-outline" size={14} color="#64748b" />
              <Text style={styles.clientPhone}>{item.phone || 'Non renseigné'}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.toggleButton,
              item.is_active ? styles.toggleButtonActive : styles.toggleButtonInactive
            ]}
            onPress={onToggle}
          >
            <Text style={[
              styles.toggleButtonText,
              item.is_active ? styles.toggleButtonTextActive : styles.toggleButtonTextInactive
            ]}>
              {item.is_active ? 'Actif' : 'Inactif'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.clientFooter}>
          <View style={styles.clientStat}>
            <Ionicons name="calendar-outline" size={14} color="#94a3b8" />
            <Text style={styles.clientStatText}>
              Client depuis {new Date(item.created_at).toLocaleDateString('fr-FR')}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#cbd5e1" />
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
    marginBottom: 20,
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
  clientCard: {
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
  clientHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  clientAvatar: {
    position: 'relative',
    marginRight: 14,
  },
  avatarImage: {
    width: 52,
    height: 52,
    borderRadius: 16,
  },
  avatarGradient: {
    width: 52,
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#fff',
  },
  clientInfo: {
    flex: 1,
  },
  clientName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  clientMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clientPhone: {
    fontSize: 14,
    color: '#64748b',
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleButtonActive: {
    backgroundColor: '#ecfdf5',
  },
  toggleButtonInactive: {
    backgroundColor: '#fef2f2',
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  toggleButtonTextActive: {
    color: '#059669',
  },
  toggleButtonTextInactive: {
    color: '#dc2626',
  },
  clientFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  clientStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  clientStatText: {
    fontSize: 12,
    color: '#94a3b8',
  },
});