import { useState } from 'react';
import { View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows, CATEGORY_COLORS } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function SearchScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [filters, setFilters] = useState({ venue_type: '', skill_level: '' });
  const router = useRouter();

  const handleSearch = async () => {
    if (!query.trim() && !filters.venue_type && !filters.skill_level) return;
    setLoading(true);
    setSearched(true);
    try {
      let params = `?search=${encodeURIComponent(query.trim())}`;
      if (filters.venue_type) params += `&venue_type=${filters.venue_type}`;
      if (filters.skill_level) params += `&skill_level=${filters.skill_level}`;
      const data = await api.get(`/sessions${params}`);
      setResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const FilterChip = ({ label, value, current, onPress }: any) => (
    <TouchableOpacity testID={`filter-${value}-btn`} style={[styles.filterChip, current === value && styles.filterActive]} onPress={onPress} activeOpacity={0.7}>
      <Text style={[styles.filterText, current === value && styles.filterTextActive]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Search Sessions</Text>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search" size={20} color={colors.textMuted} />
        <TextInput
          testID="search-input"
          style={styles.searchInput}
          placeholder="Search by name, category..."
          placeholderTextColor={colors.textMuted}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={handleSearch}
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity testID="clear-search-btn" onPress={() => { setQuery(''); setResults([]); setSearched(false); }}>
            <Ionicons name="close-circle" size={20} color={colors.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filtersRow}>
        <Text style={styles.filterLabel}>Type:</Text>
        <FilterChip label="All" value="" current={filters.venue_type} onPress={() => setFilters(f => ({ ...f, venue_type: '' }))} />
        <FilterChip label="In-person" value="in-person" current={filters.venue_type} onPress={() => setFilters(f => ({ ...f, venue_type: f.venue_type === 'in-person' ? '' : 'in-person' }))} />
        <FilterChip label="Online" value="online" current={filters.venue_type} onPress={() => setFilters(f => ({ ...f, venue_type: f.venue_type === 'online' ? '' : 'online' }))} />
      </View>

      <View style={styles.filtersRow}>
        <Text style={styles.filterLabel}>Level:</Text>
        {['beginner', 'intermediate', 'advanced'].map(level => (
          <FilterChip key={level} label={level.charAt(0).toUpperCase() + level.slice(1)} value={level} current={filters.skill_level}
            onPress={() => setFilters(f => ({ ...f, skill_level: f.skill_level === level ? '' : level }))} />
        ))}
      </View>

      <TouchableOpacity testID="search-submit-btn" style={styles.searchBtn} onPress={handleSearch} activeOpacity={0.8}>
        <Ionicons name="search" size={18} color="#FFF" />
        <Text style={styles.searchBtnText}>Search</Text>
      </TouchableOpacity>

      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>
      ) : (
        <FlatList
          testID="search-results-list"
          data={results}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <TouchableOpacity testID={`search-result-${item.id}`} style={styles.resultCard} onPress={() => router.push(`/session/${item.id}`)} activeOpacity={0.85}>
              <View style={[styles.resultIcon, { backgroundColor: (CATEGORY_COLORS[item.category] || colors.primary) + '20' }]}>
                <Ionicons name={item.venue_type === 'online' ? 'videocam' : 'location'} size={24} color={CATEGORY_COLORS[item.category] || colors.primary} />
              </View>
              <View style={styles.resultInfo}>
                <Text style={styles.resultTitle} numberOfLines={1}>{item.title}</Text>
                <Text style={styles.resultMeta}>{item.coach?.name} · {item.date} · {item.time}</Text>
                <View style={styles.resultTags}>
                  <Text style={styles.resultTag}>{item.category}</Text>
                  <Text style={styles.resultTag}>{item.skill_level}</Text>
                  <Text style={[styles.resultTag, { color: colors.primary }]}>{item.price > 0 ? `$${item.price}` : 'Free'}</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={searched ? (
            <View style={styles.empty}>
              <Ionicons name="search-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>No sessions found</Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <Ionicons name="compass-outline" size={48} color={colors.textMuted} />
              <Text style={styles.emptyText}>Search for sessions to get started</Text>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  searchBar: { flexDirection: 'row', alignItems: 'center', marginHorizontal: spacing.lg, paddingHorizontal: 16, gap: 10, backgroundColor: colors.surface, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.border, marginBottom: 12 },
  searchInput: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 12 },
  filtersRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, gap: 8, marginBottom: 8 },
  filterLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginRight: 4 },
  filterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: borderRadius.full, backgroundColor: colors.surfaceSubtle },
  filterActive: { backgroundColor: colors.primary },
  filterText: { fontSize: 12, fontWeight: '500', color: colors.textSecondary },
  filterTextActive: { color: '#FFF' },
  searchBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: spacing.lg, backgroundColor: colors.primary, borderRadius: borderRadius.full, paddingVertical: 12, marginBottom: 16, marginTop: 4 },
  searchBtnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  resultCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: borderRadius.md, marginBottom: 10, ...shadows.sm, gap: 12 },
  resultIcon: { width: 50, height: 50, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  resultInfo: { flex: 1 },
  resultTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 3 },
  resultMeta: { fontSize: 12, color: colors.textMuted, marginBottom: 5 },
  resultTags: { flexDirection: 'row', gap: 8 },
  resultTag: { fontSize: 11, fontWeight: '500', color: colors.textSecondary, textTransform: 'capitalize' },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15, color: colors.textMuted },
});
