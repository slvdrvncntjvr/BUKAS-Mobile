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
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Shield, UserPlus, ArrowLeft } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { signUpTeacher } from '@/lib/api';

const ADMIN_PIN = process.env.EXPO_PUBLIC_ADMIN_PIN || '2026';

export default function AdminScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [authenticated, setAuthenticated] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [pinError, setPinError] = useState('');

  // Teacher registration form
  const [teacherName, setTeacherName] = useState('');
  const [teacherEmail, setTeacherEmail] = useState('');
  const [teacherPin, setTeacherPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  const handleAdminAuth = async () => {
    if (adminPin === ADMIN_PIN) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setAuthenticated(true);
      setPinError('');
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setPinError('Incorrect admin PIN');
    }
  };

  const handleRegisterTeacher = async () => {
    if (!teacherName.trim() || !teacherEmail.trim() || !teacherPin) {
      Alert.alert('Missing Fields', 'Please fill in all fields.');
      return;
    }
    if (teacherPin.length !== 4) {
      Alert.alert('Invalid PIN', 'PIN must be exactly 4 digits.');
      return;
    }

    setLoading(true);
    setSuccess('');
    try {
      await signUpTeacher(teacherEmail.trim().toLowerCase(), teacherPin, teacherName.trim());
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSuccess(`✓ ${teacherName.trim()} registered successfully!`);
      setTeacherName('');
      setTeacherEmail('');
      setTeacherPin('');
    } catch (e: any) {
      Alert.alert('Registration Failed', e.message || 'Could not register teacher.');
    } finally {
      setLoading(false);
    }
  };

  if (!authenticated) {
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
          <View style={{ alignItems: 'center', marginBottom: 32 }}>
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: 'rgba(45, 90, 63, 0.1)',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
              }}
            >
              <Shield size={32} color={colors.forest} />
            </View>
            <Text
              style={{
                fontFamily: 'PlusJakartaSans_800ExtraBold',
                fontSize: 22,
                color: colors.textPrimary,
              }}
            >
              Admin Access
            </Text>
            <Text
              style={{
                fontFamily: 'PlusJakartaSans_400Regular',
                fontSize: 12,
                color: colors.textMuted,
                marginTop: 4,
              }}
            >
              Enter the master admin PIN
            </Text>
          </View>

          <TextInput
            value={adminPin}
            onChangeText={(v) => { setAdminPin(v.replace(/[^0-9]/g, '').slice(0, 4)); setPinError(''); }}
            placeholder="4-digit admin PIN"
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            keyboardType="number-pad"
            maxLength={4}
            style={{
              backgroundColor: 'white',
              borderWidth: 1,
              borderColor: pinError ? colors.coral : colors.border,
              borderRadius: 14,
              paddingHorizontal: 16,
              paddingVertical: 16,
              fontFamily: 'PlusJakartaSans_500Medium',
              fontSize: 14,
              color: colors.textPrimary,
              marginBottom: 12,
            }}
          />

          {pinError ? (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.coral, marginBottom: 12 }}>
              {pinError}
            </Text>
          ) : null}

          <Pressable onPress={handleAdminAuth}>
            <View
              style={{
                paddingVertical: 16,
                borderRadius: 18,
                backgroundColor: colors.forest,
                alignItems: 'center',
              }}
            >
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: 'white' }}>
                Verify
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.back()}
            style={{ paddingVertical: 14, marginTop: 8, alignItems: 'center' }}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 13, color: colors.textMuted }}>
              ← Back
            </Text>
          </Pressable>
        </Animated.View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: colors.cream }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 24 }}
        >
          <ArrowLeft size={20} color={colors.textSecondary} />
          <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, color: colors.textSecondary }}>
            Back
          </Text>
        </Pressable>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <View
            style={{
              width: 48,
              height: 48,
              borderRadius: 14,
              backgroundColor: 'rgba(45, 90, 63, 0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <UserPlus size={24} color={colors.forest} />
          </View>
          <View>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.textPrimary }}>
              Register Teacher
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted }}>
              Rafael Palma Elementary School
            </Text>
          </View>
        </View>

        {success ? (
          <View
            style={{
              padding: 14,
              borderRadius: 14,
              backgroundColor: 'rgba(45, 90, 63, 0.08)',
              marginBottom: 16,
            }}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.forest }}>
              {success}
            </Text>
          </View>
        ) : null}

        <View style={{ gap: 12 }}>
          <View>
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>
              Full Name
            </Text>
            <TextInput
              value={teacherName}
              onChangeText={setTeacherName}
              placeholder="e.g. Maria Santos"
              placeholderTextColor={colors.textMuted}
              style={{
                backgroundColor: 'white',
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontFamily: 'PlusJakartaSans_500Medium',
                fontSize: 14,
                color: colors.textPrimary,
              }}
            />
          </View>

          <View>
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>
              Email
            </Text>
            <TextInput
              value={teacherEmail}
              onChangeText={setTeacherEmail}
              placeholder="teacher@school.edu"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={{
                backgroundColor: 'white',
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontFamily: 'PlusJakartaSans_500Medium',
                fontSize: 14,
                color: colors.textPrimary,
              }}
            />
          </View>

          <View>
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.textMuted, marginBottom: 6 }}>
              4-Digit PIN
            </Text>
            <TextInput
              value={teacherPin}
              onChangeText={(v) => setTeacherPin(v.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="e.g. 1234"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={4}
              style={{
                backgroundColor: 'white',
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 14,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontFamily: 'PlusJakartaSans_500Medium',
                fontSize: 14,
                color: colors.textPrimary,
              }}
            />
          </View>
        </View>

        <Pressable
          onPress={handleRegisterTeacher}
          disabled={loading}
        >
          <View
            style={{
              paddingVertical: 16,
              borderRadius: 18,
              backgroundColor: colors.forest,
              alignItems: 'center',
              marginTop: 24,
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: 'white' }}>
                Register Teacher
              </Text>
            )}
          </View>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
