import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows, CATEGORY_COLORS } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function UserProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => { fetchProfile(); }, [id]);

  const fetchProfile = async () => {
    try { const data = await api.get(`/users/${id}`); setProfile(data); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleFollow = async () => {
    try { await api.post(`/users/${id}/follow`); fetchProfile(); }
    catch (e: any) { Alert.alert('Error', e.message); }
  };

  const handleMessage = async () => {
    try {
      const conv = await api.post('/conversations', { participant_id: id });
      router.push(`/chat/${conv.id}`);
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!profile) return <View style={styles.center}><Text style={styles.errorText}>User not found</Text></View>;

  const getInitials = (name: string) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  const isOwnProfile = user?.id === id;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity testID="user-back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{profile.name}</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView>
        <View style={styles.profileSection}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{getInitials(profile.name)}</Text></View>
          <Text style={styles.name}>{profile.name}</Text>
          <View style={styles.roleRow}>
            <View style={[styles.roleBadge, profile.role === 'coach' && styles.coachBadge]}>
              <Text style={[styles.roleText, profile.role === 'coach' && styles.coachText]}>{profile.role === 'coach' ? 'Coach' : 'Participant'}</Text>
            </View>
            {profile.is_verified && <Ionicons name="checkmark-circle" size={18} color={colors.primary} />}
          </View>
          {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statItem}><Text style={styles.statNum}>{profile.followers_count}</Text><Text style={styles.statLabel}>Followers</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}><Text style={styles.statNum}>{profile.following_count}</Text><Text style={styles.statLabel}>Following</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNum}>{profile.role === 'coach' ? profile.sessions_hosted : profile.sessions_attended}</Text>
            <Text style={styles.statLabel}>{profile.role === 'coach' ? 'Hosted' : 'Attended'}</Text>
          </View>
          {profile.role === 'coach' && (<><View style={styles.statDivider} /><View style={styles.statItem}><View style={styles.ratingRow}><Ionicons name="star" size={14} color={colors.accent} /><Text style={styles.statNum}>{profile.rating || '—'}</Text></View><Text style={styles.statLabel}>Rating</Text></View></>)}
        </View>

        {!isOwnProfile && (
          <View style={styles.actionsRow}>
            <TouchableOpacity testID="follow-user-btn" style={[styles.actionBtn, profile.is_following && styles.actionBtnActive]} onPress={handleFollow} activeOpacity={0.7}>
              <Ionicons name={profile.is_following ? 'person-remove' : 'person-add'} size={18} color={profile.is_following ? '#FFF' : colors.primary} />
              <Text style={[styles.actionBtnText, profile.is_following && { color: '#FFF' }]}>{profile.is_following ? 'Unfollow' : 'Follow'}</Text>
            </TouchableOpacity>
            <TouchableOpacity testID="message-user-btn" style={styles.msgBtn} onPress={handleMessage} activeOpacity={0.7}>
              <Ionicons name="chatbubble-outline" size={18} color={colors.primary} />
              <Text style={styles.actionBtnText}>Message</Text>
            </TouchableOpacity>
          </View>
        )}

        {profile.sessions?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sessions</Text>
            {profile.sessions.map((s: any) => (
              <TouchableOpacity testID={`user-session-${s.id}`} key={s.id} style={styles.sessionCard} onPress={() => router.push(`/session/${s.id}`)} activeOpacity={0.85}>
                <View style={[styles.sessionIcon, { backgroundColor: (CATEGORY_COLORS[s.category] || colors.primary) + '20' }]}>
                  <Ionicons name="fitness" size={22} color={CATEGORY_COLORS[s.category] || colors.primary} />
                </View>
                <View style={styles.sessionInfo}>
                  <Text style={styles.sessionTitle} numberOfLines={1}>{s.title}</Text>
                  <Text style={styles.sessionMeta}>{s.date} · {s.time} · {s.price > 0 ? `$${s.price}` : 'Free'}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </TouchableOpacity>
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
  errorText: { fontSize: 16, color: colors.textMuted },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, gap: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: 18, fontWeight: '600', color: colors.text },
  profileSection: { alignItems: 'center', paddingTop: 16, paddingBottom: 20, paddingHorizontal: spacing.lg },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: colors.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  avatarText: { fontSize: 28, fontWeight: '700', color: '#FFF' },
  name: { fontSize: 22, fontWeight: '700', color: colors.text },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  roleBadge: { backgroundColor: colors.primaryLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: borderRadius.full },
  coachBadge: { backgroundColor: colors.accent + '20' },
  roleText: { fontSize: 12, fontWeight: '600', color: colors.primaryDark },
  coachText: { color: colors.accent },
  bio: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20, paddingHorizontal: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surface, marginHorizontal: spacing.lg, borderRadius: borderRadius.md, padding: 16, ...shadows.sm },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontSize: 18, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  statDivider: { width: 1, height: 30, backgroundColor: colors.border },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  actionsRow: { flexDirection: 'row', gap: 12, paddingHorizontal: spacing.lg, marginTop: 16 },
  actionBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primaryLight, paddingVertical: 12, borderRadius: borderRadius.md },
  actionBtnActive: { backgroundColor: colors.primary },
  actionBtnText: { fontSize: 14, fontWeight: '600', color: colors.primary },
  msgBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: colors.primary, paddingVertical: 12, borderRadius: borderRadius.md },
  section: { paddingHorizontal: spacing.lg, marginTop: 24 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 12 },
  sessionCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: borderRadius.md, marginBottom: 8, ...shadows.sm, gap: 12 },
  sessionIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  sessionInfo: { flex: 1 },
  sessionTitle: { fontSize: 15, fontWeight: '600', color: colors.text, marginBottom: 2 },
  sessionMeta: { fontSize: 12, color: colors.textMuted },
});
