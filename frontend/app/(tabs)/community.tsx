import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, TextInput, RefreshControl, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { api } from '../../src/utils/api';
import { colors, spacing, borderRadius, shadows } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function CommunityScreen() {
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [newPost, setNewPost] = useState('');
  const [posting, setPosting] = useState(false);
  const { user } = useAuth();

  const fetchPosts = useCallback(async () => {
    try {
      const data = await api.get('/posts');
      setPosts(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const handlePost = async () => {
    if (!newPost.trim()) return;
    setPosting(true);
    try {
      await api.post('/posts', { content: newPost.trim() });
      setNewPost('');
      setShowCreate(false);
      fetchPosts();
    } catch (e: any) { Alert.alert('Error', e.message); }
    finally { setPosting(false); }
  };

  const handleLike = async (postId: string) => {
    try {
      await api.post(`/posts/${postId}/like`);
      fetchPosts();
    } catch (e) { console.error(e); }
  };

  const getInitials = (name: string) => name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
  const timeAgo = (d: string) => {
    const diff = Date.now() - new Date(d).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h`;
    return `${Math.floor(hrs / 24)}d`;
  };

  const renderPost = ({ item }: { item: any }) => (
    <View style={styles.postCard}>
      <View style={styles.postHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{getInitials(item.author?.name)}</Text>
        </View>
        <View style={styles.postMeta}>
          <View style={styles.nameRow}>
            <Text style={styles.authorName}>{item.author?.name}</Text>
            {item.author?.is_verified && <Ionicons name="checkmark-circle" size={14} color={colors.primary} />}
            {item.author?.role === 'coach' && <View style={styles.coachBadge}><Text style={styles.coachBadgeText}>Coach</Text></View>}
          </View>
          <Text style={styles.timeText}>{timeAgo(item.created_at)}</Text>
        </View>
      </View>
      <Text style={styles.postContent}>{item.content}</Text>
      <View style={styles.postActions}>
        <TouchableOpacity testID={`like-post-${item.id}-btn`} style={styles.actionBtn} onPress={() => handleLike(item.id)} activeOpacity={0.7}>
          <Ionicons name={item.likes?.includes(user?.id) ? 'heart' : 'heart-outline'} size={22} color={item.likes?.includes(user?.id) ? colors.error : colors.textMuted} />
          <Text style={styles.actionText}>{item.likes_count || 0}</Text>
        </TouchableOpacity>
        <View style={styles.actionBtn}>
          <Ionicons name="chatbubble-outline" size={20} color={colors.textMuted} />
          <Text style={styles.actionText}>{item.comments_count || 0}</Text>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Community</Text>
        <TouchableOpacity testID="create-post-btn" style={styles.createBtn} onPress={() => setShowCreate(!showCreate)} activeOpacity={0.7}>
          <Ionicons name={showCreate ? 'close' : 'create-outline'} size={22} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {showCreate && (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.createBox}>
            <TextInput testID="new-post-input" style={styles.createInput} placeholder="Share a wellness tip or update..." placeholderTextColor={colors.textMuted} value={newPost} onChangeText={setNewPost} multiline maxLength={500} />
            <TouchableOpacity testID="submit-post-btn" style={[styles.postBtn, !newPost.trim() && styles.postBtnDisabled]} onPress={handlePost} disabled={posting || !newPost.trim()} activeOpacity={0.8}>
              <Text style={styles.postBtnText}>{posting ? 'Posting...' : 'Post'}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      <FlatList
        testID="posts-list"
        data={posts}
        renderItem={renderPost}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); fetchPosts(); }} tintColor={colors.primary} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="chatbubbles-outline" size={48} color={colors.textMuted} />
            <Text style={styles.emptyText}>No posts yet. Be the first!</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: 8, paddingBottom: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  createBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  createBox: { marginHorizontal: spacing.lg, backgroundColor: colors.surface, borderRadius: borderRadius.md, padding: 16, marginBottom: 12, ...shadows.sm },
  createInput: { fontSize: 15, color: colors.text, minHeight: 80, textAlignVertical: 'top', marginBottom: 12, lineHeight: 22 },
  postBtn: { alignSelf: 'flex-end', backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 10, borderRadius: borderRadius.full },
  postBtnDisabled: { opacity: 0.5 },
  postBtnText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  list: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  postCard: { backgroundColor: colors.surface, borderRadius: borderRadius.lg, padding: 16, marginBottom: 12, ...shadows.sm },
  postHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
  avatarText: { fontSize: 16, fontWeight: '600', color: colors.primaryDark },
  postMeta: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  authorName: { fontSize: 15, fontWeight: '600', color: colors.text },
  coachBadge: { backgroundColor: colors.accent + '20', paddingHorizontal: 8, paddingVertical: 2, borderRadius: borderRadius.full },
  coachBadgeText: { fontSize: 10, fontWeight: '600', color: colors.accent },
  timeText: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  postContent: { fontSize: 15, color: colors.text, lineHeight: 22, marginBottom: 14 },
  postActions: { flexDirection: 'row', gap: 24, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionText: { fontSize: 13, color: colors.textMuted },
  empty: { alignItems: 'center', paddingTop: 60, gap: 12 },
  emptyText: { fontSize: 15, color: colors.textMuted },
});
