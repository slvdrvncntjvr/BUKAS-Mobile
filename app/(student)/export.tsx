import { useState, useCallback } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import QRCode from 'react-native-qrcode-svg';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { getStreak, getStudentAttempts, getStudentClasses, type QuizAttempt } from '@/lib/api';
import { getPendingCount } from '@/lib/sync';

export default function ExportQR() {
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);

  const [streak, setStreak] = useState(0);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [pendingSync, setPendingSync] = useState(0);
  const [loading, setLoading] = useState(true);
  const [classId, setClassId] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [profile])
  );

  const loadData = async () => {
    if (!profile) return;
    try {
      const streakData = await getStreak(profile.id);
      setStreak(streakData?.current_streak || 0);

      const attemptsData = await getStudentAttempts(profile.id);
      setAttempts(attemptsData);

      const classes = await getStudentClasses(profile.id);
      setClassId(classes[0]?.id || null);

      const pending = await getPendingCount();
      setPendingSync(pending);
    } catch (e) {
      console.error('Failed to load export data:', e);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.forest} />
      </View>
    );
  }

  // Build QR payload
  const scores = attempts.slice(0, 10).map(a => ({
    lesson_id: a.lesson_id,
    score: a.score,
    total: a.total,
    date: a.created_at,
  }));

  const qrPayload = JSON.stringify({
    student_id: profile?.id,
    student_name: profile?.full_name,
    section: profile?.section,
    grade: profile?.grade,
    class_id: classId,
    streak,
    scores,
    timestamp: new Date().toISOString(),
  });

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 32, alignItems: 'center' }} showsVerticalScrollIndicator={false}>
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.textPrimary, marginBottom: 4 }}>
          Progress QR
        </Text>
        <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, textAlign: 'center', marginBottom: 24 }}>
          Show this to your teacher to sync your progress
        </Text>

        {/* QR Code */}
        <View style={{ padding: 24, borderRadius: 24, backgroundColor: 'white', alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } }}>
          <QRCode value={qrPayload} size={200} backgroundColor="white" color={colors.textPrimary} />
        </View>

        {/* Sync status */}
        {pendingSync > 0 && (
          <View style={{ marginTop: 16, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12, backgroundColor: 'rgba(212, 160, 86, 0.1)' }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.amber }}>
              ⏳ {pendingSync} item{pendingSync > 1 ? 's' : ''} waiting to sync
            </Text>
          </View>
        )}

        {/* Summary */}
        <View style={{ width: '100%', marginTop: 24, gap: 10 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 14, color: colors.textPrimary, marginBottom: 4 }}>
            What's included:
          </Text>
          <InfoRow label="Student" value={profile?.full_name || ''} />
          <InfoRow label="Section" value={profile?.section || ''} />
          <InfoRow label="Grade" value={`${profile?.grade || 5}`} />
          <InfoRow label="Streak" value={`${streak} days`} />
          <InfoRow label="Quiz Scores" value={`${attempts.length} attempts`} />
        </View>
      </ScrollView>
    </Animated.View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, backgroundColor: 'white' }}>
      <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted }}>{label}</Text>
      <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.textPrimary }}>{value}</Text>
    </View>
  );
}
