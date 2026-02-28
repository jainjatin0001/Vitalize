import { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows, CATEGORY_COLORS } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function SessionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => { fetchSession(); }, [id]);

  const fetchSession = async () => {
    try { const data = await api.get(`/sessions/${id}`); setSession(data); }
    catch (e) { console.error(e); Alert.alert('Error', 'Session not found'); }
    finally { setLoading(false); }
  };

  const handleBook = async () => {
    if (session.price > 0) {
      router.push(`/booking/${id}`);
      return;
    }
    setBooking(true);
    try {
      await api.post(`/sessions/${id}/book`);
      Alert.alert('Booked!', 'You have successfully booked this session');
      fetchSession();
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setBooking(false); }
  };

  const handleInterest = async () => {
    try { await api.post(`/sessions/${id}/interest`); fetchSession(); }
    catch (e: any) { Alert.alert('Error', e.message); }
  };

  const handleMessage = async () => {
    if (!session?.coach?.id) return;
    try {
      const conv = await api.post('/conversations', { participant_id: session.coach.id });
      router.push(`/chat/${conv.id}`);
    } catch (e: any) { Alert.alert('Error', e.message); }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;
  if (!session) return <View style={styles.center}><Text style={styles.errorText}>Session not found</Text></View>;

  const catColor = CATEGORY_COLORS[session.category] || colors.primary;
  const spotsLeft = session.max_participants - (session.bookings_count || 0);
  const isCoachOwn = user?.id === session.coach_id;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView>
        <View style={styles.imageWrap}>
          {session.image ? (
            <Image source={{ uri: session.image }} style={styles.heroImage} resizeMode="cover" />
          ) : (
            <View style={[styles.heroPlaceholder, { backgroundColor: catColor + '20' }]}>
              <Ionicons name="fitness" size={60} color={catColor} />
            </View>
          )}
          <TouchableOpacity testID="session-back-btn" style={styles.backBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </TouchableOpacity>
          <View style={[styles.catBadge, { backgroundColor: catColor }]}>
            <Text style={styles.catBadgeText}>{session.category}</Text>
          </View>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>{session.title}</Text>
          <View style={styles.metaRow}>
            <View style={styles.ratingWrap}>
              <Ionicons name="star" size={16} color={colors.accent} />
              <Text style={styles.ratingText}>{session.rating || '—'}</Text>
              <Text style={styles.reviewCount}>({session.reviews_count} reviews)</Text>
            </View>
            <Text style={styles.priceTag}>{session.price > 0 ? `$${session.price}` : 'Free'}</Text>
          </View>

          <TouchableOpacity testID="session-coach-btn" style={styles.coachCard} onPress={() => router.push(`/user/${session.coach_id}`)} activeOpacity={0.85}>
            <View style={styles.coachAvatar}>
              <Text style={styles.coachAvatarText}>{session.coach?.name?.charAt(0) || '?'}</Text>
            </View>
            <View style={styles.coachInfo}>
              <View style={styles.coachNameRow}>
                <Text style={styles.coachName}>{session.coach?.name}</Text>
                {session.coach?.is_verified && <Ionicons name="checkmark-circle" size={16} color={colors.primary} />}
              </View>
              <View style={styles.coachStats}>
                <Ionicons name="star" size={12} color={colors.accent} />
                <Text style={styles.coachStatText}>{session.coach?.rating || '—'}</Text>
                <Text style={styles.coachStatText}>· {session.coach?.sessions_hosted} sessions</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Ionicons name="calendar" size={18} color={colors.primary} />
              <View><Text style={styles.detailLabel}>Date</Text><Text style={styles.detailValue}>{session.date}</Text></View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="time" size={18} color={colors.primary} />
              <View><Text style={styles.detailLabel}>Time</Text><Text style={styles.detailValue}>{session.time} · {session.duration}min</Text></View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name={session.venue_type === 'online' ? 'videocam' : 'location'} size={18} color={colors.primary} />
              <View><Text style={styles.detailLabel}>{session.venue_type === 'online' ? 'Online' : 'Venue'}</Text><Text style={styles.detailValue} numberOfLines={1}>{session.venue_address || 'Link shared after booking'}</Text></View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="people" size={18} color={colors.primary} />
              <View><Text style={styles.detailLabel}>Capacity</Text><Text style={styles.detailValue}>{session.bookings_count}/{session.max_participants} · {spotsLeft} spots left</Text></View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="speedometer" size={18} color={colors.primary} />
              <View><Text style={styles.detailLabel}>Level</Text><Text style={styles.detailValue}>{session.skill_level}</Text></View>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="repeat" size={18} color={colors.primary} />
              <View><Text style={styles.detailLabel}>Recurrence</Text><Text style={styles.detailValue}>{session.recurrence}</Text></View>
            </View>
          </View>

          <Text style={styles.sectionTitle}>About</Text>
          <Text style={styles.description}>{session.description}</Text>

          {session.equipment?.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>What to Bring</Text>
              {session.equipment.map((item: string, i: number) => (
                <View key={i} style={styles.equipItem}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <Text style={styles.equipText}>{item}</Text>
                </View>
              ))}
            </>
          )}

          {session.reviews?.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>Reviews</Text>
              {session.reviews.slice(0, 3).map((review: any) => (
                <View key={review.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <Text style={styles.reviewerName}>{review.user?.name}</Text>
                    <View style={styles.starsRow}>
                      {[1,2,3,4,5].map(s => <Ionicons key={s} name={s <= review.rating ? 'star' : 'star-outline'} size={14} color={colors.accent} />)}
                    </View>
                  </View>
                  {review.comment && <Text style={styles.reviewComment}>{review.comment}</Text>}
                </View>
              ))}
            </>
          )}
          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      {!isCoachOwn && (
        <View style={styles.bottomBar}>
          <TouchableOpacity testID="interest-btn" style={styles.interestBtn} onPress={handleInterest} activeOpacity={0.7}>
            <Ionicons name={session.user_interested ? 'heart' : 'heart-outline'} size={24} color={session.user_interested ? colors.error : colors.text} />
          </TouchableOpacity>
          <TouchableOpacity testID="message-coach-btn" style={styles.messageBtn} onPress={handleMessage} activeOpacity={0.7}>
            <Ionicons name="chatbubble-outline" size={22} color={colors.primary} />
          </TouchableOpacity>
          {session.user_booked ? (
            <View style={styles.bookedBtn}><Ionicons name="checkmark-circle" size={20} color="#FFF" /><Text style={styles.bookedBtnText}>Booked</Text></View>
          ) : (
            <TouchableOpacity testID="book-session-btn" style={styles.bookBtn} onPress={handleBook} disabled={booking || spotsLeft <= 0} activeOpacity={0.8}>
              {booking ? <ActivityIndicator color="#FFF" /> : (
                <Text style={styles.bookBtnText}>{spotsLeft <= 0 ? 'Full' : session.price > 0 ? `Book · $${session.price}` : 'Book Free'}</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  errorText: { fontSize: 16, color: colors.textMuted },
  imageWrap: { height: 220, position: 'relative' },
  heroImage: { width: '100%', height: '100%' },
  heroPlaceholder: { width: '100%', height: '100%', justifyContent: 'center', alignItems: 'center' },
  backBtn: { position: 'absolute', top: 12, left: 16, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'center', alignItems: 'center' },
  catBadge: { position: 'absolute', bottom: 12, left: 16, paddingHorizontal: 12, paddingVertical: 5, borderRadius: borderRadius.full },
  catBadgeText: { color: '#FFF', fontSize: 12, fontWeight: '600', textTransform: 'capitalize' },
  content: { padding: spacing.lg },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 8 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  ratingWrap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: 15, fontWeight: '600', color: colors.text },
  reviewCount: { fontSize: 13, color: colors.textMuted },
  priceTag: { fontSize: 20, fontWeight: '700', color: colors.primary },
  coachCard: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: colors.surface, borderRadius: borderRadius.md, marginBottom: 20, ...shadows.sm, gap: 12 },
  coachAvatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  coachAvatarText: { fontSize: 18, fontWeight: '600', color: colors.primaryDark },
  coachInfo: { flex: 1 },
  coachNameRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  coachName: { fontSize: 15, fontWeight: '600', color: colors.text },
  coachStats: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  coachStatText: { fontSize: 12, color: colors.textMuted },
  detailsGrid: { gap: 14, marginBottom: 24 },
  detailItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  detailLabel: { fontSize: 12, color: colors.textMuted },
  detailValue: { fontSize: 14, fontWeight: '500', color: colors.text },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 10, marginTop: 8 },
  description: { fontSize: 15, color: colors.textSecondary, lineHeight: 22, marginBottom: 16 },
  equipItem: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 },
  equipText: { fontSize: 14, color: colors.text },
  reviewCard: { backgroundColor: colors.surface, padding: 12, borderRadius: borderRadius.sm, marginBottom: 8, ...shadows.sm },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  reviewerName: { fontSize: 14, fontWeight: '600', color: colors.text },
  starsRow: { flexDirection: 'row', gap: 2 },
  reviewComment: { fontSize: 13, color: colors.textSecondary, lineHeight: 18 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', padding: 16, paddingBottom: 32, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, gap: 10 },
  interestBtn: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  messageBtn: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.primary, justifyContent: 'center', alignItems: 'center' },
  bookBtn: { flex: 1, backgroundColor: colors.primary, paddingVertical: 14, borderRadius: borderRadius.full, alignItems: 'center', ...shadows.md },
  bookBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  bookedBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', gap: 8, backgroundColor: colors.success, paddingVertical: 14, borderRadius: borderRadius.full, alignItems: 'center' },
  bookedBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
