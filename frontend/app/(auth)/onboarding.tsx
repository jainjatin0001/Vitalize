import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing, borderRadius, CATEGORY_COLORS } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

const INTERESTS = [
  { id: 'yoga', name: 'Yoga', icon: 'leaf' },
  { id: 'meditation', name: 'Meditation', icon: 'flower' },
  { id: 'sports', name: 'Sports', icon: 'football' },
  { id: 'gym', name: 'Gym & Fitness', icon: 'barbell' },
  { id: 'running', name: 'Running', icon: 'walk' },
  { id: 'martial_arts', name: 'Martial Arts', icon: 'hand-left' },
  { id: 'dance', name: 'Dance', icon: 'musical-notes' },
  { id: 'swimming', name: 'Swimming', icon: 'water' },
];

export default function OnboardingScreen() {
  const [selected, setSelected] = useState<string[]>([]);
  const { updateUser } = useAuth();
  const router = useRouter();

  const toggleInterest = (id: string) => {
    setSelected(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
  };

  const handleContinue = async () => {
    if (selected.length === 0) {
      Alert.alert('Select Interests', 'Please select at least one interest');
      return;
    }
    try {
      await updateUser({ interests: selected });
      router.replace('/(tabs)/home');
    } catch {
      router.replace('/(tabs)/home');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>What interests you?</Text>
        <Text style={styles.subtitle}>Select your wellness interests to personalize your experience</Text>

        <View style={styles.grid}>
          {INTERESTS.map(item => {
            const isSelected = selected.includes(item.id);
            const color = CATEGORY_COLORS[item.id] || colors.primary;
            return (
              <TouchableOpacity
                testID={`interest-${item.id}-btn`}
                key={item.id}
                style={[styles.card, isSelected && { borderColor: color, backgroundColor: color + '15' }]}
                onPress={() => toggleInterest(item.id)}
                activeOpacity={0.7}
              >
                <View style={[styles.iconWrap, { backgroundColor: color + '20' }]}>
                  <Ionicons name={item.icon as any} size={28} color={color} />
                </View>
                <Text style={[styles.cardText, isSelected && { color: color, fontWeight: '600' }]}>{item.name}</Text>
                {isSelected && <Ionicons name="checkmark-circle" size={22} color={color} style={styles.check} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      <View style={styles.bottom}>
        <Text style={styles.count}>{selected.length} selected</Text>
        <TouchableOpacity testID="onboarding-continue-btn" style={[styles.button, selected.length === 0 && styles.buttonDisabled]} onPress={handleContinue} activeOpacity={0.8}>
          <Text style={styles.buttonText}>Get Started</Text>
          <Ionicons name="arrow-forward" size={20} color="#FFF" />
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: 120 },
  title: { fontSize: 28, fontWeight: '700', color: colors.text, marginTop: 16 },
  subtitle: { fontSize: 16, color: colors.textSecondary, marginTop: 8, marginBottom: 32, lineHeight: 24 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47%', padding: 16, borderRadius: borderRadius.lg, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface, alignItems: 'center', gap: 10 },
  iconWrap: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  cardText: { fontSize: 14, fontWeight: '500', color: colors.textSecondary },
  check: { position: 'absolute', top: 8, right: 8 },
  bottom: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'center', padding: spacing.lg, paddingBottom: 36, backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  count: { flex: 1, fontSize: 14, color: colors.textMuted },
  button: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.primary, borderRadius: borderRadius.full, paddingVertical: 14, paddingHorizontal: 28 },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});
