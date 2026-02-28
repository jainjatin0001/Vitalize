import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../src/context/AuthContext';
import { api } from '../src/utils/api';
import { colors, spacing, borderRadius, CATEGORY_COLORS } from '../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

const CATEGORIES = [
  { id: 'yoga', name: 'Yoga' }, { id: 'meditation', name: 'Meditation' },
  { id: 'sports', name: 'Sports' }, { id: 'gym', name: 'Gym & Fitness' },
  { id: 'running', name: 'Running' }, { id: 'dance', name: 'Dance' },
  { id: 'martial_arts', name: 'Martial Arts' }, { id: 'swimming', name: 'Swimming' },
];
const LEVELS = ['all', 'beginner', 'intermediate', 'advanced'];

export default function CreateSessionScreen() {
  const [form, setForm] = useState({
    title: '', description: '', category: 'yoga', date: '2026-03-25', time: '09:00',
    duration: '60', venue_type: 'in-person', venue_address: '', max_participants: '20',
    price: '0', skill_level: 'all', recurrence: 'one-time', cancellation_policy: 'flexible',
  });
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const handleSubmit = async () => {
    if (!form.title || !form.description) {
      Alert.alert('Error', 'Please fill in title and description');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/sessions', {
        ...form,
        duration: parseInt(form.duration) || 60,
        max_participants: parseInt(form.max_participants) || 20,
        price: parseFloat(form.price) || 0,
      });
      Alert.alert('Success', 'Session created!', [{ text: 'OK', onPress: () => router.back() }]);
    } catch (e: any) {
      Alert.alert('Error', e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const update = (key: string, value: string) => setForm(f => ({ ...f, [key]: value }));

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity testID="create-session-back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="close" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Session</Text>
          <View style={{ width: 44 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Title</Text>
          <TextInput testID="session-title-input" style={styles.input} placeholder="e.g. Morning Yoga Flow" placeholderTextColor={colors.textMuted} value={form.title} onChangeText={v => update('title', v)} />

          <Text style={styles.label}>Description</Text>
          <TextInput testID="session-desc-input" style={[styles.input, styles.textArea]} placeholder="Describe your session..." placeholderTextColor={colors.textMuted} value={form.description} onChangeText={v => update('description', v)} multiline />

          <Text style={styles.label}>Category</Text>
          <View style={styles.chipGrid}>
            {CATEGORIES.map(c => (
              <TouchableOpacity key={c.id} testID={`cat-select-${c.id}`} style={[styles.chip, form.category === c.id && { backgroundColor: (CATEGORY_COLORS[c.id] || colors.primary), borderColor: (CATEGORY_COLORS[c.id] || colors.primary) }]} onPress={() => update('category', c.id)}>
                <Text style={[styles.chipText, form.category === c.id && { color: '#FFF' }]}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Date</Text>
              <TextInput testID="session-date-input" style={styles.input} placeholder="YYYY-MM-DD" placeholderTextColor={colors.textMuted} value={form.date} onChangeText={v => update('date', v)} />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.label}>Time</Text>
              <TextInput testID="session-time-input" style={styles.input} placeholder="HH:MM" placeholderTextColor={colors.textMuted} value={form.time} onChangeText={v => update('time', v)} />
            </View>
          </View>

          <View style={styles.row}>
            <View style={styles.halfField}>
              <Text style={styles.label}>Duration (min)</Text>
              <TextInput testID="session-duration-input" style={styles.input} value={form.duration} onChangeText={v => update('duration', v)} keyboardType="numeric" />
            </View>
            <View style={styles.halfField}>
              <Text style={styles.label}>Max Participants</Text>
              <TextInput testID="session-max-input" style={styles.input} value={form.max_participants} onChangeText={v => update('max_participants', v)} keyboardType="numeric" />
            </View>
          </View>

          <Text style={styles.label}>Venue Type</Text>
          <View style={styles.chipGrid}>
            {['in-person', 'online'].map(v => (
              <TouchableOpacity key={v} testID={`venue-${v}-btn`} style={[styles.chip, form.venue_type === v && styles.chipActive]} onPress={() => update('venue_type', v)}>
                <Ionicons name={v === 'online' ? 'videocam' : 'location'} size={16} color={form.venue_type === v ? '#FFF' : colors.textSecondary} />
                <Text style={[styles.chipText, form.venue_type === v && { color: '#FFF' }]}>{v === 'in-person' ? 'In-Person' : 'Online'}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {form.venue_type === 'in-person' && (
            <>
              <Text style={styles.label}>Venue Address</Text>
              <TextInput testID="session-address-input" style={styles.input} placeholder="Enter venue address" placeholderTextColor={colors.textMuted} value={form.venue_address} onChangeText={v => update('venue_address', v)} />
            </>
          )}

          <Text style={styles.label}>Price ($)</Text>
          <TextInput testID="session-price-input" style={styles.input} placeholder="0 for free" placeholderTextColor={colors.textMuted} value={form.price} onChangeText={v => update('price', v)} keyboardType="decimal-pad" />

          <Text style={styles.label}>Skill Level</Text>
          <View style={styles.chipGrid}>
            {LEVELS.map(l => (
              <TouchableOpacity key={l} testID={`level-${l}-btn`} style={[styles.chip, form.skill_level === l && styles.chipActive]} onPress={() => update('skill_level', l)}>
                <Text style={[styles.chipText, form.skill_level === l && { color: '#FFF' }]}>{l === 'all' ? 'All Levels' : l.charAt(0).toUpperCase() + l.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity testID="submit-session-btn" style={styles.submitBtn} onPress={handleSubmit} disabled={submitting} activeOpacity={0.8}>
            {submitting ? <ActivityIndicator color="#FFF" /> : <Text style={styles.submitBtnText}>Create Session</Text>}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.md, paddingVertical: 8 },
  backBtn: { width: 44, height: 44, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: colors.text },
  scroll: { paddingHorizontal: spacing.lg, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8, marginTop: 16 },
  input: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: 16, paddingVertical: 12, fontSize: 15, color: colors.text },
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: 12 },
  halfField: { flex: 1 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: borderRadius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceSubtle },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontWeight: '500', color: colors.textSecondary },
  submitBtn: { backgroundColor: colors.primary, borderRadius: borderRadius.full, paddingVertical: 16, alignItems: 'center', marginTop: 24 },
  submitBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
