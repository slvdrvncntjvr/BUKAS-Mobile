import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  FadeIn,
} from 'react-native-reanimated';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { mascot } from '@/lib/assets';
import { signInTeacher } from '@/lib/api';
import { useAuthStore } from '@/lib/store';

export default function Login() {
  const params = useLocalSearchParams<{ role: string }>();
  const role = params.role === 'teacher' ? 'teacher' : 'student';
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const refreshProfile = useAuthStore(s => s.refreshProfile);
  const setSession = useAuthStore(s => s.setSession);

  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const shake = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));

  const accent = role === 'teacher' ? colors.forest : colors.amber;
  const borderAccent = role === 'teacher' ? colors.forest : colors.amber;

  const triggerShake = () => {
    shake.value = withSequence(
      withTiming(-8, { duration: 60 }),
      withTiming(8, { duration: 60 }),
      withTiming(-6, { duration: 60 }),
      withTiming(6, { duration: 60 }),
      withTiming(0, { duration: 60 })
    );
  };

  const handleTeacherLogin = async () => {
    if (!email.trim() || !pin) {
      setError('Please enter your email and PIN.');
      triggerShake();
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await signInTeacher(email.trim().toLowerCase(), pin);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSession(data.session);
      await refreshProfile(data.user?.id);
      // Verify profile was loaded
      const currentProfile = useAuthStore.getState().profile;
      if (!currentProfile) {
        throw new Error('Profile not found. Please contact your administrator.');
      }
      router.replace('/(teacher)');
    } catch (e: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(e.message || 'Login failed. Check your credentials.');
      triggerShake();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.role !== 'student' && params.role !== 'teacher') {
      router.replace('/');
    } else if (role === 'student') {
      router.replace('/join-class');
    }
  }, [params.role]);

  if (role !== 'teacher') {
    return <View style={{ flex: 1, backgroundColor: colors.cream }} />;
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.cream }}
    >
      <Animated.View
        entering={FadeIn.duration(300)}
        style={[
          {
            flex: 1,
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 24,
            paddingHorizontal: 24,
            justifyContent: 'center',
          },
          animatedStyle,
        ]}
      >
        <View style={{ alignItems: 'center', marginBottom: 32 }}>
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              overflow: 'hidden',
              marginBottom: 12,
              borderWidth: 3,
              borderColor: borderAccent,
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
            Guro Login
          </Text>
          <Text
            style={{
              fontFamily: 'PlusJakartaSans_400Regular',
              fontSize: 12,
              color: colors.textMuted,
              marginTop: 4,
            }}
          >
            Enter your email and PIN to continue
          </Text>
        </View>

        {/* Email input */}
        <View style={{ marginBottom: 12 }}>
          <TextInput
            value={email}
            onChangeText={(v) => { setEmail(v); setError(''); }}
            placeholder="Email address"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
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
        </View>

        {/* PIN input */}
        <View style={{ position: 'relative', marginBottom: 12 }}>
          <TextInput
            value={pin}
            onChangeText={(v) => {
              setPin(v.replace(/[^0-9]/g, '').slice(0, 4));
              setError('');
            }}
            placeholder="4-digit PIN"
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
            onPress={() => setShowPin((s) => !s)}
            style={{
              position: 'absolute',
              right: 8,
              top: 0,
              bottom: 0,
              justifyContent: 'center',
              padding: 8,
            }}
            hitSlop={8}
          >
            {showPin ? (
              <EyeOff size={18} color={colors.textMuted} />
            ) : (
              <Eye size={18} color={colors.textMuted} />
            )}
          </Pressable>
        </View>

        {error ? (
          <Text
            style={{
              fontFamily: 'PlusJakartaSans_400Regular',
              fontSize: 12,
              color: colors.coral,
              marginBottom: 14,
              paddingHorizontal: 4,
            }}
          >
            {error}
          </Text>
        ) : null}

        <Pressable
          onPress={handleTeacherLogin}
          disabled={loading}
          style={{
            paddingVertical: 16,
            borderRadius: 18,
            backgroundColor: accent,
            alignItems: 'center',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? (
            <ActivityIndicator color="white" size="small" />
          ) : (
            <Text
              style={{
                fontFamily: 'PlusJakartaSans_700Bold',
                fontSize: 15,
                color: 'white',
              }}
            >
              Log In
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={() => router.replace('/')}
          style={{ paddingVertical: 14, marginTop: 8, alignItems: 'center' }}
          hitSlop={8}
        >
          <Text
            style={{
              fontFamily: 'PlusJakartaSans_500Medium',
              fontSize: 13,
              color: colors.textMuted,
            }}
          >
            ← Back to role selection
          </Text>
        </Pressable>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}
