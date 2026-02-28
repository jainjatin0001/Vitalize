import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Image, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows, CATEGORY_COLORS } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

const CATEGORIES = [
  { id: 'all', name: 'All', icon: 'grid' },
  { id: 'yoga', name: 'Yoga', icon: 'leaf' },
  { id: 'meditation', name: 'Meditation', icon: 'flower' },
  { id: 'gym', name: 'Gym', icon: 'barbell' },
  { id: 'running', name: 'Running', icon: 'walk' },
  { id: 'sports', name: 'Sports', icon: 'football' },
  { id: 'dance', name: 'Dance', icon: 'musical-notes' },
];

export default function HomeScreen() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  const fetchSessions = useCallback(async () => {
    try {
      const params = category !== 'all' ? `?category=${category}` : '';
      const data = await api.get(`/sessions${params}`);
      setSessions(data);
    } catch (e) {
      console.error('Failed to fetch sessions:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category]);

  useEffect(() => { setLoading(true); fetchSessions(); }, [fetchSessions]);

  const onRefresh = () => { setRefreshing(true); fetchSessions(); };

  const renderSession = ({ item }: { item: any }) => {
    const catColor = CATEGORY_COLORS[item.category] || colors.primary;
    return (
      <TouchableOpacity testID={`session-card-${item.id}`} style={styles.card} onPress={() => router.push(`/session/${item.id}`)} activeOpacity={0.85}>
        <View style={styles.cardImage}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={styles.image} resizeMode="cover" />
          ) : (
            <View style={[styles.imagePlaceholder, { backgroundColor: catColor + '20' }]}>
              <Ionicons name={(CATEGORIES.find(c => c.id === item.category)?.icon || 'fitness') as any} size={40} color={catColor} />
            </View>
          )}
          <View style={[styles.badge, { backgroundColor: catColor }]}>
            <Text style={styles.badgeText}>{item.category}</Text>
          </View>
          {item.price > 0 ? (
            <View style={styles.priceBadge}>
              <Text style={styles.priceText}>${item.price}</Text>
            </View>
          ) : (
            <View style={[styles.priceBadge, { backgroundColor: colors.success }]}>
              <Text style={styles.priceText}>Free</Text>
            </View>
          )}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={1}>{item.title}</Text>
          <View style={styles.cardMeta}>
            <Ionicons name="person-circle" size={16} color={colors.textMuted} />
            <Text style={styles.metaText}>{item.coach?.name || 'Coach'}</Text>
            {item.coach?.is_verified && <Ionicons name="checkmark-circle" size={14} color={colors.primary} />}
          </View>
          <View style={styles.cardFooter}>
            <View style={styles.cardInfo}>
              <Ionicons name="calendar-outline" size={14} color={colors.textMuted} />
              <Text style={styles.infoText}>{item.date}</Text>
            </View>
            <View style={styles.cardInfo}>
              <Ionicons name="time-outline" size={14} color={colors.textMuted} />
              <Text style={styles.infoText}>{item.time}</Text>
            </View>
            <View style={styles.cardInfo}>
              <Ionicons name={item.venue_type === 'online' ? 'videocam-outline' : 'location-outline'} size={14} color={colors.textMuted} />
              <Text style={styles.infoText}>{item.venue_type === 'online' ? 'Online' : 'In-person'}</Text>
            </View>
          </View>
          <View style={styles.cardStats}>
            <View style={styles.ratingWrap}>
              <Ionicons name="star" size={14} color={colors.accent} />
              <Text style={styles.ratingText}>{item.rating || '—'}</Text>
            </View>
            <Text style={styles.spotsText}>{item.bookings_count || 0}/{item.max_participants} spots</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]}</Text>
          <Text style={styles.headerSub}>Find your next session</Text>
        </View>
        <TouchableOpacity testID="notifications-btn" onPress={() => router.push('/notifications')} style={styles.notifBtn}>
          <Ionicons name="notifications-outline" size={24} color={colors.text} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={CATEGORIES}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.catList}
        keyExtractor={i => i.id}
        renderItem={({ item: cat }) => (
          <TouchableOpacity testID={`cat-${cat.id}-btn`} style={[styles.catChip, category === cat.id && styles.catChipActive]} onPress={() => setCategory(cat.id)} activeOpacity={0.7}>
            <Ionicons name={cat.icon as any} size={16} color={category === cat.id ? '#FFF' : colors.textSecondary} />
            <Text style={[styles.catText, category === cat.id && styles.catTextActive]}>{cat.name}</Text>
          </TouchableOpacity>
        )}
      />

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : (
        <FlatList
          testID="sessions-list"
          data={sessions}
          renderItem={renderSession}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="calendar-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No sessions found</Text>
            </View>
          }
        />
      )}

      {user?.role === 'coach' && (
        <TouchableOpacity testID="create-session-fab" style={styles.fab} onPress={() => router.push('/create-session')} activeOpacity={0.85}>
          <Ionicons name="add" size={28} color="#FFF" />
        </TouchableOpacity>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: 8, paddingBottom: 12 },
  greeting: { fontSize: 24, fontWeight: '700', color: colors.text },
  headerSub: { fontSize: 14, color: colors.textSecondary, marginTop: 2 },
  notifBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceSubtle, justifyContent: 'center', alignItems: 'center' },
  catList: { paddingHorizontal: spacing.lg, gap: 8, marginBottom: 8 },
  catChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: borderRadius.full, backgroundColor: colors.surfaceSubtle },
  catChipActive: { backgroundColor: colors.primary },
  catText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  catTextActive: { color: '#FFF' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, marginBottom: 16, overflow: 'hidden', ...shadows.md },
  cardImage: { height: 160, position: 'relative' },
  image: { width: '100%', height: '100%' },
  imagePlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  badge: { position: 'absolute', top: 12, left: 12, paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  badgeText: { color: '#FFF', fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  priceBadge: { position: 'absolute', top: 12, right: 12, backgroundColor: colors.secondary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  priceText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  cardBody: { padding: 14 },
  cardTitle: { fontSize: 17, fontWeight: '600', color: colors.text, marginBottom: 6 },
  cardMeta: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 10 },
  metaText: { fontSize: 13, color: colors.textSecondary },
  cardFooter: { flexDirection: 'row', gap: 14, marginBottom: 10 },
  cardInfo: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  infoText: { fontSize: 12, color: colors.textMuted },
  cardStats: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ratingWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 13, fontWeight: '600', color: colors.text },
  spotsText: { fontSize: 12, color: colors.textMuted },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 16, color: colors.textMuted },
  fab: { position: 'absolute', bottom: 24, right: 24, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', ...shadows.lg },
});
