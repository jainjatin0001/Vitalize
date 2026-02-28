import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function ProfileScreen() {
  const { user, logout, refreshUser } = useAuth();
  const [bookings, setBookings] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  useEffect(() => { fetchBookings(); }, []);

  const fetchBookings = async () => {
    try {
      const data = await api.get('/bookings');
      setBookings(data);
    } catch (e) { console.error(e); }
    finally { setRefreshing(false); }
  };

  const getInitials = (name: string) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const onRefresh = () => { setRefreshing(true); refreshUser(); fetchBookings(); };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}>
        <View style={styles.profileSection}>
          <View style={styles.avatarLg}>
            <Text style={styles.avatarLgText}>{getInitials(user?.name || '')}</Text>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <View style={styles.roleRow}>
            <View style={[styles.roleBadge, user?.role === 'coach' && styles.coachRoleBadge]}>
              <Text style={[styles.roleText, user?.role === 'coach' && styles.coachRoleText]}>
                {user?.role === 'coach' ? 'Coach' : 'Participant'}
              </Text>
            </View>
            {user?.is_verified && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
          </View>
          {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}
          <Text style={styles.email}>{user?.email}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{user?.followers_count || 0}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{user?.following_count || 0}</Text>
            <Text style={styles.statLabel}>Following</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{user?.role === 'coach' ? user?.sessions_hosted : user?.sessions_attended}</Text>
            <Text style={styles.statLabel}>{user?.role === 'coach' ? 'Hosted' : 'Attended'}</Text>
          </View>
          {user?.role === 'coach' && (
            <>
              <View style={styles.statDivider} />
              <View style={styles.statItem}>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={14} color={colors.accent} />
                  <Text style={styles.statNum}>{user?.rating || '—'}</Text>
                </View>
                <Text style={styles.statLabel}>Rating</Text>
              </View>
            </>
          )}
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity testID="edit-profile-btn" style={styles.actionBtn} onPress={() => router.push('/edit-profile')} activeOpacity={0.7}>
            <Ionicons name="create-outline" size={20} color={colors.primary} />
            <Text style={styles.actionBtnText}>Edit Profile</Text>
          </TouchableOpacity>
          {user?.role === 'coach' && (
            <TouchableOpacity testID="coach-dashboard-btn" style={[styles.actionBtn, styles.dashboardBtn]} onPress={() => router.push('/coach-dashboard')} activeOpacity={0.7}>
              <Ionicons name="bar-chart-outline" size={20} color={colors.accent} />
              <Text style={[styles.actionBtnText, { color: colors.accent }]}>Dashboard</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>My Bookings</Text>
          {bookings.length === 0 ? (
            <View style={styles.emptyBookings}>
              <Text style={styles.emptyText}>No bookings yet</Text>
            </View>
          ) : (
            bookings.slice(0, 5).map(booking => (
              <TouchableOpacity testID={`booking-${booking.id}`} key={booking.id} style={styles.bookingCard} onPress={() => router.push(`/session/${booking.session_id}`)} activeOpacity={0.85}>
                <View style={styles.bookingLeft}>
                  <Text style={styles.bookingTitle} numberOfLines={1}>{booking.session?.title || 'Session'}</Text>
                  <Text style={styles.bookingMeta}>{booking.session?.coach?.name} · {booking.session?.date}</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: booking.status === 'confirmed' ? colors.success + '20' : colors.warning + '20' }]}>
                  <Text style={[styles.statusText, { color: booking.status === 'confirmed' ? colors.success : colors.warning }]}>{booking.status}</Text>
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interests</Text>
          <View style={styles.interestsWrap}>
            {(user?.interests || []).map((interest: string) => (
              <View key={interest} style={styles.interestChip}>
                <Text style={styles.interestText}>{interest}</Text>
              </View>
            ))}
            {(user?.interests || []).length === 0 && <Text style={styles.emptyText}>No interests selected</Text>}
          </View>
        </View>

        <TouchableOpacity testID="logout-btn" style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  profileSection: { alignItems: 'center', paddingTop: 24, paddingBottom: 20, paddingHorizontal: spacing.lg },
  avatarLg: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarLgText: { fontSize: 28, fontWeight: '700', color: '#FFF' },
  name: { fontSize: 22, fontWeight: '700', color: colors.text },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  roleBadge: { backgroundColor: colors.primaryLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: borderRadius.full },
  coachRoleBadge: { backgroundColor: colors.accent + '20' },
  roleText: { fontSize: 12, fontWeight: '600', color: colors.primaryDark },
  coachRoleText: { color: colors.accent },
  bio: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20, paddingHorizontal: 20 },
  email: { fontSize: 13, color: colors.textMuted, marginTop: 4 },
  statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface, marginHorizontal: spacing.lg, borderRadius: borderRadius.md, padding: 16, ...shadows.sm },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: colors.border },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionsRow: { flexDirection: 'row', gap: 12, paddingHorizontal: spacing.lg, marginTop: 16 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primaryLight, paddingVertical: 12, borderRadius: borderRadius.md },
  dashboardBtn: { backgroundColor: colors.accent + '15' },
  actionBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  section: { paddingHorizontal: spacing.lg, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 12 },
  emptyBookings: { padding: 24, alignItems: 'center' },
  emptyText: { fontSize: 14, color: colors.textMuted },
  bookingCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: borderRadius.md, marginBottom: 8, ...shadows.sm },
  bookingLeft: { flex: 1 },
  bookingTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  bookingMeta: { fontSize: 12, color: colors.textMuted },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: borderRadius.full },
  statusText: { fontSize: 11, fontWeight: '600', textTransform: 'capitalize' },
  interestsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  interestChip: { backgroundColor: colors.primaryLight, paddingHorizontal: 14, paddingVertical: 6, borderRadius: borderRadius.full },
  interestText: { fontSize: 13, fontWeight: '500', color: colors.primaryDark, textTransform: 'capitalize' },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: spacing.lg, marginTop: 32, paddingVertical: 14, borderRadius: borderRadius.md, borderWidth: 1, borderColor: colors.error + '30' },
  logoutText: { fontSize: 15, fontWeight: '600', color: colors.error },
});
