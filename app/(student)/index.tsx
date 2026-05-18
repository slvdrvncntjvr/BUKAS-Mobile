import { useCallback, useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Flame, ChevronRight, LogOut } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { owlHardworking } from '@/lib/assets';
import { useAuthStore } from '@/lib/store';
import {
  getSubjects,
  getStreak,
  getStudentAttempts,
  getStudentProgress,
  getStudentClasses,
  getLessonsForSubject,
  type Subject,
  type QuizAttempt,
} from '@/lib/api';

export default function StudentHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);
  const signOut = useAuthStore(s => s.signOut);

  const [streak, setStreak] = useState(0);
  const [subjects, setSubjects] = useState<(Subject & { progress: number })[]>([]);
  const [recent, setRecent] = useState<QuizAttempt[]>([]);
  const [lessonNames, setLessonNames] = useState<Record<string, string>>({});

  useFocusEffect(
    useCallback(() => {
      if (!profile) return;
      loadData();
    }, [profile])
  );

  const loadData = async () => {
    if (!profile) return;

    try {
      // Load streak
      const streakData = await getStreak(profile.id);
      setStreak(streakData?.current_streak || 0);

      // Load subjects
      const subjectsData = await getSubjects(profile.grade || 5);

      // Load student progress to compute subject completion
      const progressData = await getStudentProgress(profile.id);
      const completedLessonIds = new Set(progressData.map(p => p.lesson_id));

      // Load classes for the student
      const classes = await getStudentClasses(profile.id);
      const classId = classes[0]?.id;

      // Load lessons per subject to calculate progress
      const subjectsWithProgress = await Promise.all(
        subjectsData.map(async (subject) => {
          const lessons = await getLessonsForSubject(subject.id, classId);
          const completed = lessons.filter(l => completedLessonIds.has(l.id)).length;
          const progress = lessons.length > 0 ? Math.round((completed / lessons.length) * 100) : 0;
          return { ...subject, progress };
        })
      );
      setSubjects(subjectsWithProgress);

      // Load recent attempts
      const attempts = await getStudentAttempts(profile.id);
      setRecent(attempts.slice(0, 3));

      // Build lesson name map from attempts
      const names: Record<string, string> = {};
      for (const a of attempts.slice(0, 3)) {
        if (!names[a.lesson_id]) {
          names[a.lesson_id] = a.lesson_id; // Will show ID as fallback
        }
      }
      setLessonNames(names);
    } catch (e) {
      console.error('Failed to load student data:', e);
    }
  };

  const handleLogout = async () => {
    router.replace('/');
    setTimeout(() => signOut(), 100);
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    return `${diffDays} days ago`;
  };

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingHorizontal: 20,
          paddingBottom: 24,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 28,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted }}>
              Magandang umaga! 👋
            </Text>
            <Text
              style={{
                fontFamily: 'PlusJakartaSans_800ExtraBold',
                fontSize: 24,
                color: colors.textPrimary,
                marginTop: 4,
              }}
            >
              {profile?.full_name ?? 'Student'}
            </Text>
            <Text
              style={{
                fontFamily: 'PlusJakartaSans_400Regular',
                fontSize: 12,
                color: colors.textSecondary,
                marginTop: 4,
              }}
            >
              Grade {profile?.grade || 5} — Section {profile?.section || ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View
              style={{
                paddingHorizontal: 12,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: colors.amber,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Flame size={14} color="white" />
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', color: 'white', fontSize: 13 }}>
                {streak}
              </Text>
            </View>
            <Pressable onPress={handleLogout} hitSlop={8} style={{ padding: 8 }}>
              <LogOut size={18} color={colors.textMuted} />
            </Pressable>
          </View>
        </View>

        {/* Streak Banner */}
        <View
          style={{
            borderRadius: 22,
            padding: 18,
            marginBottom: 24,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 14,
            backgroundColor: colors.forest,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', color: 'rgba(255,255,255,0.7)', fontSize: 12 }}>
              Daily Streak
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', color: 'white', fontSize: 24, marginTop: 4 }}>
              {streak} Days 🔥
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', color: 'rgba(255,255,255,0.7)', fontSize: 12, marginTop: 4 }}>
              {streak > 0 ? 'Keep it up! Review a lesson today.' : 'Start your streak — open a lesson!'}
            </Text>
          </View>
          <Image source={owlHardworking} style={{ width: 56, height: 56, borderRadius: 14 }} contentFit="cover" />
        </View>

        {/* Subjects */}
        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.textPrimary, marginBottom: 14 }}>
          My Subjects
        </Text>
        <View style={{ gap: 12 }}>
          {subjects.map((subject) => (
            <Pressable
              key={subject.id}
              onPress={() => router.push(`/(student)/subject/${subject.id}` as any)}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 14,
                  padding: 16,
                  borderRadius: 20,
                  backgroundColor: 'white',
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                }}
              >
              <View
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: `${subject.color}15`,
                }}
              >
                <Text style={{ fontSize: 22 }}>{subject.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: colors.textPrimary }}>
                  {subject.name}
                </Text>
                <View style={{ width: '100%', height: 8, borderRadius: 999, marginTop: 8, backgroundColor: colors.creamDark, overflow: 'hidden' }}>
                  <View style={{ width: `${subject.progress}%`, height: '100%', backgroundColor: subject.color }} />
                </View>
              </View>
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: subject.color }}>
                {subject.progress}%
              </Text>
              <ChevronRight size={18} color={colors.textMuted} />
            </View>
            </Pressable>
          ))}
        </View>

        {/* Recent Activity */}
        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.textPrimary, marginTop: 32, marginBottom: 14 }}>
          Recent Activity
        </Text>
        <View style={{ gap: 10 }}>
          {recent.length > 0 ? (
            recent.map((attempt) => (
              <View
                key={attempt.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  padding: 12,
                  borderRadius: 14,
                  backgroundColor: 'white',
                  borderWidth: 1,
                  borderColor: colors.borderLight,
                }}
              >
                <View style={{ width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.creamDark }}>
                  <Text style={{ fontSize: 14 }}>📋</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.textPrimary }}>
                    Quiz
                  </Text>
                  <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 11, color: colors.textMuted }}>
                    Score: {attempt.score}/{attempt.total}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 13, color: colors.forest }}>
                    {Math.round((attempt.score / attempt.total) * 100)}%
                  </Text>
                  <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 10, color: colors.textMuted }}>
                    {formatDate(attempt.created_at)}
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <View style={{ padding: 20, borderRadius: 14, backgroundColor: 'white', alignItems: 'center' }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted }}>
                No activity yet. Start a lesson! 📚
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}
