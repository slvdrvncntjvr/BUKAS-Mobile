import { useState, useCallback } from 'react';
import { View, Text, ScrollView, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { getTeacherClasses, getClassRecords } from '@/lib/api';

function scoreColor(score: number) {
  if (score >= 70) return colors.forest;
  if (score >= 50) return colors.amber;
  return colors.coral;
}

export default function RecordsScreen() {
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);

  const [records, setRecords] = useState<{ id: string; name: string; scores: Record<string, number>; avg: number }[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, [profile])
  );

  const loadRecords = async () => {
    if (!profile) return;
    try {
      const classes = await getTeacherClasses(profile.id);
      if (!classes.length) { setLoading(false); return; }
      const data = await getClassRecords(classes[0].id);
      setRecords(data);
      // Extract all subject names
      const allSubjects = new Set<string>();
      data.forEach(r => Object.keys(r.scores).forEach(s => allSubjects.add(s)));
      setSubjects(Array.from(allSubjects));
    } catch (e) {
      console.error('Records load error:', e);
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
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.textPrimary, marginBottom: 16 }}>
          Class Records
        </Text>

        {records.length === 0 ? (
          <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingVertical: 40 }}>
            No quiz data yet. Students need to complete quizzes first.
          </Text>
        ) : (
          <View style={{ gap: 12 }}>
            {records.map(student => (
              <View key={student.id} style={{ backgroundColor: 'white', borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.borderLight }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: colors.textPrimary }}>{student.name}</Text>
                  <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 13, color: scoreColor(student.avg) }}>{student.avg}%</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {subjects.map(subj => {
                    const score = student.scores[subj];
                    return (
                      <View key={subj} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10, backgroundColor: score != null ? `${scoreColor(score)}10` : colors.creamDark }}>
                        <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 11, color: score != null ? scoreColor(score) : colors.textMuted }}>
                          {subj}: {score != null ? `${score}%` : '--'}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </Animated.View>
  );
}
