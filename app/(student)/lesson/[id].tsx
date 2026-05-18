import { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '@/lib/colors';
import { owlHardworking } from '@/lib/assets';
import { BackButton } from '@/components/BackButton';
import { useAuthStore } from '@/lib/store';
import { getLesson, markLessonComplete, updateStreak, type Lesson } from '@/lib/api';
import { addToSyncQueue } from '@/lib/sync';

export default function LessonViewer() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLesson();
  }, [id]);

  const loadLesson = async () => {
    if (!id) return;
    try {
      const data = await getLesson(id);
      setLesson(data);
    } catch (e) {
      console.error('Failed to load lesson:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleComplete = async () => {
    if (!profile || !id) return;
    try {
      await markLessonComplete(profile.id, id);
      await updateStreak(profile.id);
    } catch {
      // Queue for offline sync
      await addToSyncQueue({
        table: 'progress',
        operation: 'upsert',
        payload: { student_id: profile.id, lesson_id: id, completed_at: new Date().toISOString() },
        conflictColumn: 'student_id,lesson_id',
      });
    }
    router.push(`/(student)/quiz/${id}` as any);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.forest} />
      </View>
    );
  }

  if (!lesson) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 14, color: colors.textMuted }}>Lesson not found.</Text>
      </View>
    );
  }

  const content = lesson.content_json || [];

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <BackButton />

        {/* Header */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.textPrimary }}>
            {lesson.title}
          </Text>
          {lesson.duration && (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 6 }}>
              ⏱ {lesson.duration} • MATATAG Aligned
            </Text>
          )}
        </View>

        {/* Content sections */}
        <View style={{ gap: 20 }}>
          {content.map((section, idx) => (
            <View key={idx} style={{ padding: 16, borderRadius: 16, backgroundColor: 'white', borderWidth: 1, borderColor: colors.borderLight }}>
              {section.heading && (
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.textPrimary, marginBottom: 8 }}>
                  {section.heading}
                </Text>
              )}
              <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textSecondary, lineHeight: 20 }}>
                {section.text}
              </Text>
            </View>
          ))}
        </View>

        {/* Tommy encouragement */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, backgroundColor: 'rgba(45, 90, 63, 0.06)', marginTop: 24 }}>
          <Image source={owlHardworking} style={{ width: 44, height: 44, borderRadius: 12 }} contentFit="cover" />
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.forest }}>
              Great job reading! 🎉
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 12, color: colors.textMuted, marginTop: 2 }}>
              Ready to test what you learned?
            </Text>
          </View>
        </View>

        {/* Take Quiz button */}
        <Pressable onPress={handleComplete}>
          <View
            style={{
              paddingVertical: 16,
              borderRadius: 18,
              backgroundColor: colors.forest,
              alignItems: 'center',
              marginTop: 20,
            }}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: 'white' }}>
              Take Quiz →
            </Text>
          </View>
        </Pressable>
      </ScrollView>
    </Animated.View>
  );
}
