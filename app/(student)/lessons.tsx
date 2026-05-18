import { useState, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { ChevronRight } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { getSubjects, getStudentProgress, getStudentClasses, getLessonsForSubject, type Subject } from '@/lib/api';

export default function LessonsHub() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);
  const [subjects, setSubjects] = useState<(Subject & { progress: number; lessonCount: number })[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadSubjects();
    }, [profile])
  );

  const loadSubjects = async () => {
    if (!profile) return;
    try {
      const subjectsData = await getSubjects(profile.grade || 5);
      const progressData = await getStudentProgress(profile.id);
      const completedIds = new Set(progressData.map(p => p.lesson_id));
      const classes = await getStudentClasses(profile.id);
      const classId = classes[0]?.id;

      const withProgress = await Promise.all(
        subjectsData.map(async (subject) => {
          const lessons = await getLessonsForSubject(subject.id, classId);
          const completed = lessons.filter(l => completedIds.has(l.id)).length;
          const progress = lessons.length > 0 ? Math.round((completed / lessons.length) * 100) : 0;
          return { ...subject, progress, lessonCount: lessons.length };
        })
      );
      setSubjects(withProgress);
    } catch (e) {
      console.error('Failed to load subjects:', e);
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
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 24, color: colors.textPrimary, marginTop: 4 }}>All Lessons</Text>
        <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 4, marginBottom: 24 }}>
          Pick a subject to explore — Grade 5 MATATAG aligned.
        </Text>

        <View style={{ gap: 14 }}>
          {subjects.map((subject) => (
            <Pressable key={subject.id} onPress={() => router.push(`/(student)/subject/${subject.id}` as any)}>
              <View style={{ padding: 18, borderRadius: 22, backgroundColor: 'white', borderWidth: 1, borderColor: colors.borderLight, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ width: 56, height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: `${subject.color}15` }}>
                <Text style={{ fontSize: 26 }}>{subject.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: colors.textPrimary }}>{subject.name}</Text>
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
                  {subject.lessonCount} lessons | {subject.progress}% complete
                </Text>
                <View style={{ width: '100%', height: 6, borderRadius: 999, marginTop: 8, backgroundColor: colors.creamDark, overflow: 'hidden' }}>
                  <View style={{ width: `${subject.progress}%`, height: '100%', backgroundColor: subject.color }} />
                </View>
              </View>
              <ChevronRight size={20} color={colors.textMuted} />
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Animated.View>
  );
}
