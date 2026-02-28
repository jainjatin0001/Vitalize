import { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, RefreshControl, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function BookingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [booked, setBooked] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const fetchSession = async () => {
      try { const data = await api.get(`/sessions/${id}`); setSession(data); }
      catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    fetchSession();
  }, [id]);

  const handlePay = async () => {
    setProcessing(true);
    // Mock payment - simulate processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    try {
      await api.post(`/sessions/${id}/book`);
      setBooked(true);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color={colors.primary} /></View>;

  if (booked) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.successContainer}>
          <View style={styles.successIcon}><Ionicons name="checkmark-circle" size={72} color={colors.success} /></View>
          <Text style={styles.successTitle}>Booking Confirmed!</Text>
          <Text style={styles.successText}>You're all set for {session?.title}</Text>
          <Text style={styles.successDetail}>{session?.date} at {session?.time}</Text>
          <TouchableOpacity testID="booking-done-btn" style={styles.doneBtn} onPress={() => router.replace('/(tabs)/home')} activeOpacity={0.8}>
            <Text style={styles.doneBtnText}>Back to Home</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity testID="booking-back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.sessionSummary}>
          <Text style={styles.sessionTitle}>{session?.title}</Text>
          <Text style={styles.sessionMeta}>{session?.coach?.name} · {session?.date} · {session?.time}</Text>
          <Text style={styles.sessionMeta}>{session?.duration} min · {session?.venue_type === 'online' ? 'Online' : session?.venue_address}</Text>
        </View>

        <View style={styles.priceCard}>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Session Fee</Text>
            <Text style={styles.priceValue}>${session?.price?.toFixed(2)}</Text>
          </View>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Service Fee</Text>
            <Text style={styles.priceValue}>$0.00</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.priceRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>${session?.price?.toFixed(2)}</Text>
          </View>
        </View>

        <View style={styles.paymentSection}>
          <Text style={styles.sectionTitle}>Payment Method</Text>
          <View style={styles.paymentCard}>
            <Ionicons name="card" size={24} color={colors.primary} />
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentTitle}>Mock Payment</Text>
              <Text style={styles.paymentDesc}>Test mode - no real charge</Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
          </View>
        </View>

        <View style={styles.policySection}>
          <Ionicons name="shield-checkmark" size={18} color={colors.success} />
          <Text style={styles.policyText}>Cancellation: {session?.cancellation_policy} policy</Text>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity testID="confirm-payment-btn" style={styles.payBtn} onPress={handlePay} disabled={processing} activeOpacity={0.8}>
          {processing ? (
            <><ActivityIndicator color="#FFF" /><Text style={styles.payBtnText}>Processing...</Text></>
          ) : (
            <Text style={styles.payBtnText}>Pay ${session?.price?.toFixed(2)}</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  sessionSummary: { backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: 16, marginBottom: 16, ...shadows.sm },
  sessionTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: 6 },
  sessionMeta: { fontSize: 13, color: colors.textSecondary, marginBottom: 2 },
  priceCard: { backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: 16, marginBottom: 16, ...shadows.sm },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  priceLabel: { fontSize: 14, color: colors.textSecondary },
  priceValue: { fontSize: 14, fontWeight: '500', color: colors.text },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: 8 },
  totalLabel: { fontSize: 16, fontWeight: '600', color: colors.text },
  totalValue: { fontSize: 18, fontWeight: '700', color: colors.primary },
  paymentSection: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.text, marginBottom: 10 },
  paymentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: borderRadius.md, ...shadows.sm, gap: 12 },
  paymentInfo: { flex: 1 },
  paymentTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  paymentDesc: { fontSize: 12, color: colors.textMuted },
  policySection: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: colors.success + '10', borderRadius: borderRadius.md },
  policyText: { fontSize: 13, color: colors.success, fontWeight: '500' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 16, paddingBottom: 32, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  payBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.primary, paddingVertical: 16, borderRadius: borderRadius.full },
  payBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  successContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: spacing.lg },
  successIcon: { marginBottom: 24 },
  successTitle: { fontSize: 28, fontWeight: '700', color: colors.text, marginBottom: 8 },
  successText: { fontSize: 16, color: colors.textSecondary, textAlign: 'center' },
  successDetail: { fontSize: 14, color: colors.primary, fontWeight: '600', marginTop: 8, marginBottom: 32 },
  doneBtn: { backgroundColor: colors.primary, paddingVertical: 14, paddingHorizontal: 40, borderRadius: borderRadius.full },
  doneBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
