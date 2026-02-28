import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { colors, spacing, borderRadius } from '../../src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function SignupScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('participant');
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const router = useRouter();

  const handleSignup = async () => {
    if (!name || !email || !password) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }
    setLoading(true);
    try {
      await signup(email.trim().toLowerCase(), password, name.trim(), role);
      router.replace('/(auth)/onboarding');
    } catch (e: any) {
      Alert.alert('Signup Failed', e.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <TouchableOpacity testID="signup-back-btn" onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </TouchableOpacity>

          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join the Vitalize community</Text>

          <View style={styles.roleSection}>
            <Text style={styles.label}>I want to join as</Text>
            <View style={styles.roleRow}>
              <TouchableOpacity testID="role-participant-btn" style={[styles.roleCard, role === 'participant' && styles.roleActive]} onPress={() => setRole('participant')} activeOpacity={0.7}>
                <Ionicons name="person" size={28} color={role === 'participant' ? colors.primary : colors.textMuted} />
                <Text style={[styles.roleText, role === 'participant' && styles.roleTextActive]}>Participant</Text>
                <Text style={styles.roleDesc}>Browse & join sessions</Text>
              </TouchableOpacity>
              <TouchableOpacity testID="role-coach-btn" style={[styles.roleCard, role === 'coach' && styles.roleActive]} onPress={() => setRole('coach')} activeOpacity={0.7}>
                <Ionicons name="fitness" size={28} color={role === 'coach' ? colors.primary : colors.textMuted} />
                <Text style={[styles.roleText, role === 'coach' && styles.roleTextActive]}>Coach</Text>
                <Text style={styles.roleDesc}>Host & manage sessions</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="person-outline" size={20} color={colors.textMuted} />
              <TextInput testID="signup-name-input" style={styles.input} placeholder="John Doe" placeholderTextColor={colors.textMuted} value={name} onChangeText={setName} />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="mail-outline" size={20} color={colors.textMuted} />
              <TextInput testID="signup-email-input" style={styles.input} placeholder="your@email.com" placeholderTextColor={colors.textMuted} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.inputWrap}>
              <Ionicons name="lock-closed-outline" size={20} color={colors.textMuted} />
              <TextInput testID="signup-password-input" style={styles.input} placeholder="Min. 6 characters" placeholderTextColor={colors.textMuted} value={password} onChangeText={setPassword} secureTextEntry />
            </View>
          </View>

          <TouchableOpacity testID="signup-submit-btn" style={styles.button} onPress={handleSignup} disabled={loading} activeOpacity={0.8}>
            {loading ? <ActivityIndicator color="#FFF" /> : <Text style={styles.buttonText}>Create Account</Text>}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity testID="go-to-login-btn" onPress={() => router.back()}>
              <Text style={styles.linkText}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingBottom: 40 },
  backBtn: { marginTop: 8, marginBottom: 16, width: 44, height: 44, justifyContent: 'center' },
  title: { fontSize: 28, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 16, color: colors.textSecondary, marginTop: 4, marginBottom: 28 },
  roleSection: { marginBottom: 24 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 10 },
  roleRow: { flexDirection: 'row', gap: 12 },
  roleCard: { flex: 1, padding: 16, borderRadius: borderRadius.md, borderWidth: 2, borderColor: colors.border, alignItems: 'center', gap: 6 },
  roleActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  roleText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  roleTextActive: { color: colors.primaryDark },
  roleDesc: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  inputGroup: { marginBottom: 18 },
  inputWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: colors.border, borderRadius: borderRadius.md, paddingHorizontal: 16, gap: 12 },
  input: { flex: 1, fontSize: 16, color: colors.text, paddingVertical: 14 },
  button: { backgroundColor: colors.primary, borderRadius: borderRadius.full, paddingVertical: 16, alignItems: 'center', marginTop: 8, shadowColor: colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  buttonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { fontSize: 14, color: colors.textSecondary },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.primary },
});
