import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function MessagesScreen() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const router = useRouter();

  const fetchConversations = useCallback(async () => {
    try {
      const data = await api.get('/conversations');
      setConversations(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchConversations(); }, [fetchConversations]);

  const getInitials = (name: string) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
      </View>

      <FlatList
        testID="conversations-list"
        data={conversations}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchConversations(); }} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <TouchableOpacity testID={`conv-${item.id}-btn`} style={styles.convCard} onPress={() => router.push(`/chat/${item.id}`)} activeOpacity={0.85}>
            <View style={[styles.avatar, item.unread_count > 0 && styles.avatarUnread]}>
              <Text style={styles.avatarText}>{getInitials(item.other_user?.name)}</Text>
            </View>
            <View style={styles.convInfo}>
              <View style={styles.convTop}>
                <Text style={[styles.convName, item.unread_count > 0 && styles.convNameBold]}>{item.other_user?.name}</Text>
                {item.other_user?.role === 'coach' && <View style={styles.coachBadge}><Text style={styles.coachBadgeText}>Coach</Text></View>}
              </View>
              <Text style={[styles.lastMsg, item.unread_count > 0 && styles.lastMsgBold]} numberOfLines={1}>{item.last_message || 'No messages yet'}</Text>
            </View>
            {item.unread_count > 0 && (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadText}>{item.unread_count}</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>No conversations yet</Text>
            <Text style={styles.emptySubText}>Book a session to start chatting with a coach</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { paddingHorizontal: spacing.lg, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  convCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, padding: 14, borderRadius: borderRadius.md, marginBottom: 8, ...shadows.sm, gap: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  avatarUnread: { borderWidth: 2, borderColor: colors.primary },
  avatarText: { fontSize: 17, fontWeight: '600', color: colors.primaryDark },
  convInfo: { flex: 1 },
  convTop: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  convName: { fontSize: 15, fontWeight: '500', color: colors.text },
  convNameBold: { fontWeight: '700' },
  coachBadge: { backgroundColor: colors.accent + '20', paddingHorizontal: 6, paddingVertical: 1, borderRadius: borderRadius.full },
  coachBadgeText: { fontSize: 10, fontWeight: '600', color: colors.accent },
  lastMsg: { fontSize: 13, color: colors.textMuted },
  lastMsgBold: { color: colors.text, fontWeight: '500' },
  unreadBadge: { backgroundColor: colors.primary, width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  unreadText: { color: '#FFF', fontSize: 11, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyText: { fontSize: 16, color: colors.textMuted },
  emptySubText: { fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingHorizontal: 40 },
});
