import { useState, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { PlayCircle } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { BackButton } from '@/components/BackButton';
import { useAuthStore } from '@/lib/store';
import { getLessonsForSubject, getStudentProgress, getStudentClasses, getSubjects, type Lesson, type Subject } from '@/lib/api';

export default function SubjectLessons() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);

  const [lessons, setLessons] = useState<(Lesson & { done: boolean })[]>([]);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadLessons();
    }, [id, profile])
  );

  const loadLessons = async () => {
    if (!id || !profile) return;
    try {
      const subjects = await getSubjects(profile.grade || 5);
      const subj = subjects.find(s => s.id === id);
      setSubject(subj || null);

      const classes = await getStudentClasses(profile.id);
      const classId = classes[0]?.id;
      const lessonsData = await getLessonsForSubject(id, classId);

      const progressData = await getStudentProgress(profile.id);
      const completedIds = new Set(progressData.map(p => p.lesson_id));

      setLessons(lessonsData.map(l => ({ ...l, done: completedIds.has(l.id) })));
    } catch (e) {
      console.error('Failed to load lessons:', e);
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

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 32 }} showsVerticalScrollIndicator={false}>
        <BackButton onPress={() => router.back()} />

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <Text style={{ fontSize: 32 }}>{subject?.icon || '📚'}</Text>
          <View>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.textPrimary }}>
              {subject?.name || 'Subject'}
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted }}>
              {lessons.length} modules • Grade 5 MATATAG
            </Text>
          </View>
        </View>

        <View style={{ gap: 12 }}>
          {lessons.map((lesson, idx) => (
            <Pressable key={lesson.id} onPress={() => router.push(`/(student)/lesson/${lesson.id}` as any)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 20, backgroundColor: 'white', borderWidth: 1, borderColor: colors.borderLight }}>
              <View style={{ width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: lesson.done ? colors.forest : colors.creamDark }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', color: lesson.done ? 'white' : colors.textMuted, fontSize: 14 }}>
                  {lesson.done ? '✓' : idx + 1}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: colors.textPrimary }}>{lesson.title}</Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 4 }}>{lesson.description || ''}</Text>
              </View>
              <View style={{ alignItems: 'center' }}>
                <PlayCircle size={24} color={lesson.done ? colors.forest : colors.textMuted} />
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 10, color: colors.textMuted, marginTop: 4 }}>{lesson.duration || ''}</Text>
              </View>
              </View>
            </Pressable>
          ))}
          {lessons.length === 0 && (
            <View style={{ padding: 24, borderRadius: 16, backgroundColor: 'white', alignItems: 'center' }}>
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted }}>
                No lessons available yet. Check back soon!
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}
