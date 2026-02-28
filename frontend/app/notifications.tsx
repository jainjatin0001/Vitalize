import { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { api } from '../src/utils/api';
import { colors, spacing, borderRadius, shadows } from '../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

const NOTIF_ICONS: Record<string, { name: string; color: string }> = {
  booking: { name: 'calendar', color: colors.primary },
  follow: { name: 'person-add', color: colors.info },
  message: { name: 'chatbubble', color: colors.accent },
  review: { name: 'star', color: colors.warning },
};

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();

  const fetchNotifications = async () => {
    try { const data = await api.get('/notifications'); setNotifications(data); }
    catch (e) { console.error(e); }
    finally { setRefreshing(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAllRead = async () => {
    try { await api.put('/notifications/read-all'); fetchNotifications(); }
    catch (e) { console.error(e); }
  };

  const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity testID="notif-back-btn" onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Notifications</Text>
        <TouchableOpacity testID="mark-all-read-btn" onPress={markAllRead} style={styles.readAllBtn}>
          <Text style={styles.readAllText}>Read all</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        testID="notifications-list"
        data={notifications}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchNotifications(); }} tintColor={colors.primary} />}
        renderItem={({ item }) => {
          const icon = NOTIF_ICONS[item.type] || { name: 'notifications', color: colors.textMuted };
          return (
            <View style={[styles.notifCard, !item.read && styles.notifUnread]}>
              <View style={[styles.notifIcon, { backgroundColor: icon.color + '15' }]}>
                <Ionicons name={icon.name as any} size={20} color={icon.color} />
              </View>
              <View style={styles.notifContent}>
                <Text style={[styles.notifTitle, !item.read && styles.notifTitleBold]}>{item.title}</Text>
                <Text style={styles.notifMessage} numberOfLines={2}>{item.message}</Text>
                <Text style={styles.notifTime}>{timeAgo(item.created_at)}</Text>
              </View>
              {!item.read && <View style={styles.unreadDot} />}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}><Ionicons name="notifications-off-outline" size={48} color={colors.textMuted} /><Text style={styles.emptyText}>No notifications</Text></View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingVertical: 10, gap: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center' },
  title: { flex: 1, fontSize: 20, fontWeight: '700', color: colors.text },
  readAllBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  readAllText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 40 },
  notifCard: { flexDirection: 'row', alignItems: 'center', padding: 14, backgroundColor: colors.surface, borderRadius: borderRadius.md, marginBottom: 8, ...shadows.sm, gap: 12 },
  notifUnread: { backgroundColor: colors.primaryLight },
  notifIcon: { width: 42, height: 42, borderRadius: 21, justifyContent: 'center', alignItems: 'center' },
  notifContent: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: '500', color: colors.text, marginBottom: 2 },
  notifTitleBold: { fontWeight: '700' },
  notifMessage: { fontSize: 13, color: colors.textSecondary, lineHeight: 18, marginBottom: 4 },
  notifTime: { fontSize: 11, color: colors.textMuted },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary },
  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyText: { fontSize: 15, color: colors.textMuted },
});
