import { useState, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import Animated, { FadeIn } from 'react-native-reanimated';
import { colors } from '@/lib/colors';
import { owlSuccess, owlYay, owlOnwards } from '@/lib/assets';
import { useAuthStore } from '@/lib/store';
import { getQuizQuestions, submitQuizAttempt, updateStreak, type QuizQuestion } from '@/lib/api';
import { addToSyncQueue } from '@/lib/sync';

export default function QuizScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentQ, setCurrentQ] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [answers, setAnswers] = useState<number[]>([]);

  useEffect(() => {
    setCurrentQ(0);
    setSelected(null);
    setSubmitted(false);
    setScore(0);
    setFinished(false);
    setAnswers([]);
    setLoading(true);
    loadQuiz();
  }, [id]);

  const loadQuiz = async () => {
    if (!id) return;
    try {
      const data = await getQuizQuestions(id);
      setQuestions(data);
    } catch (e) {
      console.error('Failed to load quiz:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = (idx: number) => {
    if (submitted) return;
    setSelected(idx);
  };

  const handleSubmit = async () => {
    if (selected === null) return;
    setSubmitted(true);

    const correct = selected === questions[currentQ].correct_index;
    if (correct) {
      setScore(s => s + 1);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    const newAnswers = [...answers, selected];
    setAnswers(newAnswers);

    // Auto-advance after delay
    setTimeout(() => {
      if (currentQ + 1 < questions.length) {
        setCurrentQ(currentQ + 1);
        setSelected(null);
        setSubmitted(false);
      } else {
        // Quiz finished
        const finalScore = score + (correct ? 1 : 0);
        setScore(finalScore);
        setFinished(true);
        saveAttempt(finalScore, newAnswers);
      }
    }, 1100);
  };

  const saveAttempt = async (finalScore: number, finalAnswers: number[]) => {
    if (!profile || !id) return;
    const attempt = {
      student_id: profile.id,
      lesson_id: id,
      score: finalScore,
      total: questions.length,
      answers_json: finalAnswers,
    };
    try {
      await submitQuizAttempt(attempt);
      await updateStreak(profile.id);
    } catch {
      await addToSyncQueue({
        table: 'quiz_attempts',
        operation: 'insert',
        payload: attempt,
      });
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.forest} />
      </View>
    );
  }

  if (questions.length === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 16, color: colors.textPrimary, textAlign: 'center' }}>
          No quiz questions available for this lesson yet.
        </Text>
        <Pressable onPress={() => router.back()} style={{ marginTop: 16, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 14, backgroundColor: colors.forest }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 14, color: 'white' }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    const owlImage = pct >= 80 ? owlYay : pct >= 50 ? owlSuccess : owlOnwards;

    return (
      <Animated.View entering={FadeIn.duration(400)} style={{ flex: 1, backgroundColor: colors.cream, paddingTop: insets.top + 40, paddingHorizontal: 24, alignItems: 'center' }}>
        <Image source={owlImage} style={{ width: 120, height: 120, borderRadius: 24, marginBottom: 24 }} contentFit="cover" />
        <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 28, color: colors.textPrimary }}>
          {pct >= 80 ? 'Excellent! 🎉' : pct >= 50 ? 'Good Job! 👏' : 'Keep Trying! 💪'}
        </Text>
        <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 14, color: colors.textMuted, marginTop: 8 }}>
          You scored {score} out of {questions.length}
        </Text>

        {/* Score bar */}
        <View style={{ width: '100%', height: 12, borderRadius: 999, backgroundColor: colors.creamDark, marginTop: 24, overflow: 'hidden' }}>
          <View style={{ width: `${pct}%`, height: '100%', backgroundColor: pct >= 80 ? colors.forest : pct >= 50 ? colors.amber : colors.coral, borderRadius: 999 }} />
        </View>
        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 18, color: colors.forest, marginTop: 12 }}>
          {pct}%
        </Text>

        <Pressable onPress={() => router.replace('/(student)')}>
          <View
            style={{
              paddingVertical: 16,
              paddingHorizontal: 40,
              borderRadius: 18,
              backgroundColor: colors.forest,
              marginTop: 32,
            }}
          >
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: 'white' }}>Back to Home</Text>
          </View>
        </Pressable>
      </Animated.View>
    );
  }

  const q = questions[currentQ];

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        {/* Progress */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 24 }}>
          <View style={{ flex: 1, height: 6, borderRadius: 999, backgroundColor: colors.creamDark, overflow: 'hidden' }}>
            <View style={{ width: `${((currentQ + 1) / questions.length) * 100}%`, height: '100%', backgroundColor: colors.forest }} />
          </View>
          <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 12, color: colors.textMuted }}>
            {currentQ + 1}/{questions.length}
          </Text>
        </View>

        {/* Question */}
        <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 18, color: colors.textPrimary, marginBottom: 20, lineHeight: 26 }}>
          {q.question}
        </Text>

        {/* Options */}
        <View style={{ gap: 12 }}>
          {q.options.map((option, idx) => {
            const isSelected = selected === idx;
            const isCorrect = idx === q.correct_index;
            let bgColor = 'white';
            let borderColor = colors.border;

            if (submitted) {
              if (isCorrect) { bgColor = 'rgba(45, 90, 63, 0.1)'; borderColor = colors.forest; }
              else if (isSelected && !isCorrect) { bgColor = 'rgba(224, 122, 95, 0.1)'; borderColor = colors.coral; }
            } else if (isSelected) {
              bgColor = 'rgba(45, 90, 63, 0.05)'; borderColor = colors.forest;
            }

            return (
              <Pressable key={idx} onPress={() => handleSelect(idx)}
                style={{ padding: 16, borderRadius: 16, backgroundColor: bgColor, borderWidth: 1.5, borderColor }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, color: colors.textPrimary }}>
                  {option}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Submit button */}
        {!submitted && (
          <Pressable
            onPress={handleSubmit}
            disabled={selected === null}
          >
            <View
              style={{
                paddingVertical: 16,
                borderRadius: 18,
                backgroundColor: selected !== null ? colors.forest : colors.creamDark,
                alignItems: 'center',
                marginTop: 24,
              }}
            >
              <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: selected !== null ? 'white' : colors.textMuted }}>
                Check Answer
              </Text>
            </View>
          </Pressable>
        )}
      </ScrollView>
    </Animated.View>
  );
}
