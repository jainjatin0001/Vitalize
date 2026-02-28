import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api } from '../src/utils/api';
import { colors, spacing, borderRadius, shadows } from '../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function CoachDashboardScreen() {
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchDashboard = async () => {
    try { const data = await api.get('/coach/dashboard'); setDashboard(data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  };

  useEffect(() => { fetchDashboard(); }, []);

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity testID="dashboard-back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Coach Dashboard</Text>
        <TouchableOpacity testID="create-from-dashboard-btn" onPress={() => router.push('/create-session')} style={styles.addBtn}>
          <Ionicons name="add" size={24} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchDashboard(); }} tintColor={colors.primary} />}>
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.primary }]}>
            <Ionicons name="calendar" size={24} color="#FFF" />
            <Text style={styles.statNum}>{dashboard?.total_sessions || 0}</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.accent }]}>
            <Ionicons name="people" size={24} color="#FFF" />
            <Text style={styles.statNum}>{dashboard?.total_participants || 0}</Text>
            <Text style={styles.statLabel}>Participants</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.success }]}>
            <Ionicons name="cash" size={24} color="#FFF" />
            <Text style={styles.statNum}>${dashboard?.total_earnings?.toFixed(0) || 0}</Text>
            <Text style={styles.statLabel}>Earnings</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.info }]}>
            <Ionicons name="star" size={24} color="#FFF" />
            <Text style={styles.statNum}>{dashboard?.rating || '—'}</Text>
            <Text style={styles.statLabel}>Rating</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your Sessions</Text>
          {(dashboard?.sessions || []).length === 0 ? (
            <View style={styles.empty}><Text style={styles.emptyText}>No sessions yet. Create your first!</Text></View>
          ) : (
            dashboard.sessions.map((s: any) => (
              <TouchableOpacity testID={`dashboard-session-${s.id}`} key={s.id} style={styles.sessionCard} onPress={() => router.push(`/session/${s.id}`)} activeOpacity={0.85}>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle} numberOfLines={1}>{s.title}</Text>
                  <Text style={styles.sessionMeta}>{s.date} · {s.time} · {s.duration}min</Text>
                  <View style={styles.sessionStats}>
                    <View style={styles.miniStat}>
                      <Ionicons name="people" size={14} color={colors.textMuted} />
                      <Text style={styles.miniStatText}>{s.attendees || 0}/{s.max_participants}</Text>
                    </View>
                    <View style={styles.miniStat}>
                      <Ionicons name="cash" size={14} color={colors.success} />
                      <Text style={[styles.miniStatText, { color: colors.success }]}>${s.earnings?.toFixed(0) || 0}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {(dashboard?.reviews || []).length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Reviews</Text>
            {dashboard.reviews.slice(0, 5).map((r: any) => (
              <View key={r.id} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewerName}>{r.user?.name}</Text>
                  <View style={styles.starsRow}>
                    {[1,2,3,4,5].map(s => <Ionicons key={s} name={s <= r.rating ? 'star' : 'star-outline'} size={14} color={colors.accent} />)}
                  </View>
                </View>
                {r.comment && <Text style={styles.reviewComment}>{r.comment}</Text>}
              </View>
            ))}
          </View>
        )}
        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, gap: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 20, fontWeight: '700', color: colors.text },
  addBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: spacing.lg, gap: 12, marginTop: 8 },
  statCard: { width: '47%', borderRadius: borderRadius.md, padding: 16, alignItems: 'center', gap: 6, ...shadows.md },
  statNum: { fontSize: 24, fontWeight: '700', color: '#FFF' },
  statLabel: { fontSize: 12, fontWeight: '500', color: 'rgba(255,255,255,0.8)' },
  section: { paddingHorizontal: spacing.lg, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 12 },
  empty: { padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, color: colors.textMuted },
  sessionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: borderRadius.md, marginBottom: 8, ...shadows.sm },
  sessionInfo: { flex: 1 },
  sessionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 3 },
  sessionMeta: { fontSize: 12, color: colors.textMuted, marginBottom: 6 },
  sessionStats: { flexDirection: 'row', gap: 16 },
  miniStat: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  miniStatText: { fontSize: 12, color: colors.textMuted },
  reviewCard: { backgroundColor: colors.surface, padding: 12, borderRadius: borderRadius.sm, marginBottom: 8, ...shadows.sm },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  reviewerName: { fontSize: 14, fontWeight: '600', color: colors.text },
  starsRow: { flexDirection: 'row', gap: 2 },
  reviewComment: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
});
