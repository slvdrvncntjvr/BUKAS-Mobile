import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { mascot } from '@/lib/assets';
import { signUpStudent, signInStudent, getClassByCode } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

type Step = 'code' | 'register' | 'login';

export default function JoinClass() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const refreshProfile = useAuthStore(s => s.refreshProfile);

  const [step, setStep] = useState<Step>('code');
  const [classCode, setClassCode] = useState('');
  const [className, setClassName] = useState('');
  const [classSection, setClassSection] = useState('');

  const [fullName, setFullName] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCheckCode = async () => {
    if (classCode.length < 6) {
      setError('Enter a 6-character class code.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const classInfo = await getClassByCode(classCode.toUpperCase());
      if (!classInfo) {
        setError('Class not found. Check the code and try again.');
        return;
      }
      setClassName(classInfo.name);
      setClassSection(classInfo.section);
      setStep('register');
    } catch (e: any) {
      setError(e.message || 'Could not find class.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!fullName.trim()) {
      setError('Enter your full name.');
      return;
    }
    if (pin.length !== 4) {
      setError('PIN must be exactly 4 digits.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await signUpStudent(fullName.trim(), classCode.toUpperCase(), pin);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshProfile();
      router.replace('/(student)');
    } catch (e: any) {
      // If account exists, try to sign in instead
      if (e.message?.includes('already registered') || e.message?.includes('already been registered')) {
        setStep('login');
        setError('Account exists. Enter your PIN to log in.');
      } else {
        setError(e.message || 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!fullName.trim() || pin.length !== 4) {
      setError('Enter your name and 4-digit PIN.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await signInStudent(fullName.trim(), classCode.toUpperCase(), pin);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      await refreshProfile();
      router.replace('/(student)');
    } catch (e: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(e.message || 'Login failed. Check your name and PIN.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.cream }}
    >
      <Animated.View
        entering={FadeIn.duration(300)}
        style={{
          flex: 1,
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: 24,
          justifyContent: 'center',
        }}
      >
        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View
            style={{
              width: 72,
              height: 72,
              borderRadius: 36,
              overflow: 'hidden',
              marginBottom: 12,
              borderWidth: 3,
              borderColor: colors.amber,
            }}
          >
            <Image source={mascot} style={{ width: '100%', height: '100%' }} contentFit="cover" />
          </View>
          <Text
            style={{
              fontFamily: 'PlusJakartaSans_800ExtraBold',
              fontSize: 22,
              color: colors.textPrimary,
            }}
          >
            {step === 'code' ? 'Join a Class' : step === 'register' ? 'Create Account' : 'Welcome Back'}
          </Text>
          <Text
            style={{
              fontFamily: 'PlusJakartaSans_400Regular',
              fontSize: 12,
              color: colors.textMuted,
              marginTop: 4,
              textAlign: 'center',
            }}
          >
            {step === 'code'
              ? 'Enter the class code from your teacher'
              : step === 'register'
              ? `Joining ${className} — ${classSection}`
              : `Log in to ${className}`}
          </Text>
        </View>

        {/* Step: Enter class code */}
        {step === 'code' && (
          <View>
            <TextInput
              value={classCode}
              onChangeText={(v) => { setClassCode(v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)); setError(''); }}
              placeholder="6-character code (e.g. A1B2C3)"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              maxLength={6}
              style={{
                backgroundColor: 'white',
                borderWidth: 1,
                borderColor: error ? colors.coral : colors.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 16,
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 18,
                color: colors.textPrimary,
                textAlign: 'center',
                letterSpacing: 4,
              }}
            />
          </View>
        )}

        {/* Step: Register */}
        {(step === 'register' || step === 'login') && (
          <View style={{ gap: 12 }}>
            <TextInput
              value={fullName}
              onChangeText={(v) => { setFullName(v); setError(''); }}
              placeholder="Your full name"
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: 'white',
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 16,
                fontFamily: 'PlusJakartaSans_500Medium',
                fontSize: 14,
                color: colors.textPrimary,
              }}
            />
            <View style={{ position: 'relative' }}>
              <TextInput
                value={pin}
                onChangeText={(v) => { setPin(v.replace(/[^0-9]/g, '').slice(0, 4)); setError(''); }}
                placeholder="Set a 4-digit PIN"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPin}
                keyboardType="number-pad"
                maxLength={4}
                style={{
                  backgroundColor: 'white',
                  borderWidth: 1,
                  borderColor: error ? colors.coral : colors.border,
                  borderRadius: 14,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                  fontFamily: 'PlusJakartaSans_500Medium',
                  fontSize: 14,
                  color: colors.textPrimary,
                }}
              />
              <Pressable
                onPress={() => setShowPin(s => !s)}
                style={{ position: 'absolute', right: 8, top: 0, bottom: 0, justifyContent: 'center', padding: 8 }}
                hitSlop={8}
              >
                {showPin ? <EyeOff size={18} color={colors.textMuted} /> : <Eye size={18} color={colors.textMuted} />}
              </Pressable>
            </View>
          </View>
        )}

        {error ? (
          <Text
            style={{
              fontFamily: 'PlusJakartaSans_400Regular',
              fontSize: 12,
              color: colors.coral,
              marginTop: 12,
              paddingHorizontal: 4,
            }}
          >
            {error}
          </Text>
        ) : null}

        {/* Action button */}
        <Pressable
          onPress={step === 'code' ? handleCheckCode : step === 'register' ? handleRegister : handleLogin}
          disabled={loading}
        >
          <View
            style={{
              paddingVertical: 16,
              borderRadius: 18,
              backgroundColor: colors.amber,
              alignItems: 'center',
              marginTop: 20,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: 'white' }}>
                {step === 'code' ? 'Find My Class' : step === 'register' ? 'Join Class' : 'Log In'}
              </Text>
            )}
          </View>
        </Pressable>

        {/* Existing student? */}
        {step === 'register' && (
          <Pressable
            onPress={() => setStep('login')}
            style={{ paddingVertical: 12, marginTop: 4, alignItems: 'center' }}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 13, color: colors.textMuted }}>
              Already joined before? Log in
            </Text>
          </Pressable>
        )}

        {step === 'login' && (
          <Pressable
            onPress={() => setStep('register')}
            style={{ paddingVertical: 12, marginTop: 4, alignItems: 'center' }}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 13, color: colors.textMuted }}>
              New student? Create account
            </Text>
          </Pressable>
        )}

        {/* Back */}
        <Pressable
          onPress={() => step === 'code' ? router.replace('/') : setStep('code')}
          style={{ paddingVertical: 14, marginTop: 4, alignItems: 'center' }}
          hitSlop={8}
        >
          <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 13, color: colors.textMuted }}>
            ← {step === 'code' ? 'Back to role selection' : 'Enter different code'}
          </Text>
        </Pressable>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}
