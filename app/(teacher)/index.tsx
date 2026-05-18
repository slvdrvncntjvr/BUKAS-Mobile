import { useState, useCallback, ReactNode } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator, TextInput, Alert } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Users, BookOpen, TrendingUp, AlertTriangle, LogOut, Copy } from 'lucide-react-native';
import * as Clipboard from 'expo-clipboard';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { getTeacherClasses, getTeacherDashboardStats, getClassStudentStats, createClass } from '@/lib/api';

export default function TeacherDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useAuthStore(s => s.profile);
  const signOut = useAuthStore(s => s.signOut);

  const [stats, setStats] = useState({ studentCount: 0, lessonCount: 0, avgMastery: 0, needHelp: 0 });
  const [students, setStudents] = useState<{ id: string; name: string; mastery: number; status: string }[]>([]);
  const [classCode, setClassCode] = useState('');
  const [hasClass, setHasClass] = useState(true);
  const [loading, setLoading] = useState(true);
  const [className, setClassName] = useState('');
  const [gradeLevel, setGradeLevel] = useState('');
  const [section, setSection] = useState('');
  const [creating, setCreating] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [profile])
  );

  const loadData = async () => {
    if (!profile) return;
    try {
      const classes = await getTeacherClasses(profile.id);
      if (classes.length === 0) { setHasClass(false); setLoading(false); return; }
      setHasClass(true);
      const cls = classes[0];
      setClassCode(cls.code);

      const [dashStats, studentStats] = await Promise.all([
        getTeacherDashboardStats(profile.id, cls.id),
        getClassStudentStats(cls.id),
      ]);
      setStats(dashStats);
      setStudents(studentStats.slice(0, 5));
    } catch (e) {
      console.error('Dashboard load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    router.replace('/');
    // Small delay to let navigation happen before clearing state
    setTimeout(() => signOut(), 100);
  };

  const handleCreateClass = async () => {
    if (!className.trim() || !gradeLevel.trim() || !section.trim()) {
      Alert.alert('Missing Info', 'Please fill in all fields.');
      return;
    }
    if (!profile) return;
    setCreating(true);
    try {
      const cls = await createClass(className.trim(), parseInt(gradeLevel), section.trim(), profile.id);
      setClassCode(cls.code);
      setHasClass(true);
      await loadData();
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Failed to create class.');
    } finally {
      setCreating(false);
    }
  };

  const copyClassCode = async () => {
    await Clipboard.setStringAsync(classCode);
    Alert.alert('Copied!', `Class code "${classCode}" copied to clipboard.`);
  };

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.forest} />
      </View>
    );
  }

  if (!hasClass) {
    return (
      <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
        <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 22, color: colors.textPrimary }}>
              Welcome, Guro! 👋
            </Text>
            <Pressable onPress={handleLogout} hitSlop={8} style={{ padding: 8 }}>
              <LogOut size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <View style={{ backgroundColor: 'white', borderRadius: 20, padding: 20, borderWidth: 1, borderColor: colors.borderLight }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 16, color: colors.textPrimary, marginBottom: 4 }}>
              Create Your Class
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted, marginBottom: 20 }}>
              Set up your class to get a code your students can use to join.
            </Text>

            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>Class Name</Text>
            <TextInput
              value={className}
              onChangeText={setClassName}
              placeholder="e.g. Math 4 - Morning"
              placeholderTextColor={colors.textMuted}
              style={{ backgroundColor: colors.cream, borderRadius: 14, padding: 14, fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, color: colors.textPrimary, marginBottom: 14, borderWidth: 1, borderColor: colors.border }}
            />

            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>Grade Level</Text>
            <TextInput
              value={gradeLevel}
              onChangeText={setGradeLevel}
              placeholder="e.g. 4"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              style={{ backgroundColor: colors.cream, borderRadius: 14, padding: 14, fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, color: colors.textPrimary, marginBottom: 14, borderWidth: 1, borderColor: colors.border }}
            />

            <Text style={{ fontFamily: 'PlusJakartaSans_500Medium', fontSize: 12, color: colors.textSecondary, marginBottom: 6 }}>Section</Text>
            <TextInput
              value={section}
              onChangeText={setSection}
              placeholder="e.g. Sampaguita"
              placeholderTextColor={colors.textMuted}
              style={{ backgroundColor: colors.cream, borderRadius: 14, padding: 14, fontFamily: 'PlusJakartaSans_500Medium', fontSize: 14, color: colors.textPrimary, marginBottom: 14, borderWidth: 1, borderColor: colors.border }}
            />

            <Pressable onPress={handleCreateClass} disabled={creating}>
              <View style={{ paddingVertical: 16, borderRadius: 18, backgroundColor: colors.forest, alignItems: 'center', marginTop: 8, opacity: creating ? 0.7 : 1 }}>
                {creating ? (
                  <ActivityIndicator color="white" size="small" />
                ) : (
                  <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: 'white' }}>Create Class</Text>
                )}
              </View>
            </Pressable>
          </View>
        </ScrollView>
      </Animated.View>
    );
  }

  return (
    <Animated.View entering={FadeIn.duration(300)} style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingHorizontal: 20, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 26 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted }}>
              Good morning, Guro! 👋
            </Text>
            <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 24, color: colors.textPrimary, marginTop: 4 }}>
              {profile?.full_name ?? 'Teacher Dashboard'}
            </Text>
            {classCode ? (
              <Pressable onPress={copyClassCode} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.forest }}>
                  Class Code: {classCode}
                </Text>
                <Copy size={12} color={colors.forest} />
                <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 11, color: colors.textMuted }}>
                  • {stats.studentCount} students
                </Text>
              </Pressable>
            ) : null}
          </View>
          <Pressable onPress={handleLogout} hitSlop={8} style={{ padding: 8 }}>
            <LogOut size={20} color={colors.textMuted} />
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
          <StatCard icon={<Users size={18} color={colors.forest} />} label="Students" value={`${stats.studentCount}`} tint={colors.forest} />
          <StatCard icon={<BookOpen size={18} color={colors.indigo} />} label="Lessons" value={`${stats.lessonCount}`} tint={colors.indigo} />
          <StatCard icon={<TrendingUp size={18} color={colors.amber} />} label="Avg. Mastery" value={`${stats.avgMastery}%`} tint={colors.amber} />
          <StatCard icon={<AlertTriangle size={18} color={colors.coral} />} label="Need Help" value={`${stats.needHelp}`} tint={colors.coral} />
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 15, color: colors.textPrimary }}>
            Students Overview
          </Text>
          <Pressable onPress={() => router.push('/(teacher)/records')}>
            <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: colors.forest }}>View All →</Text>
          </Pressable>
        </View>

        <View style={{ gap: 10 }}>
          {students.map((student) => {
            const masteryColor = student.mastery >= 70 ? colors.forest : student.mastery >= 50 ? colors.amber : colors.coral;
            const initialBg = student.status === 'needs-help' ? 'rgba(224,122,95,0.1)' : student.status === 'excellent' ? 'rgba(45,90,63,0.1)' : colors.creamDark;
            const initialFg = student.status === 'needs-help' ? colors.coral : student.status === 'excellent' ? colors.forest : colors.textMuted;
            return (
              <View key={student.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: 'white', borderRadius: 14, borderWidth: 1, borderColor: colors.borderLight }}>
                <View style={{ width: 36, height: 36, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: initialBg }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: initialFg }}>
                    {student.name.split(' ').map(n => n[0]).join('')}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: 'PlusJakartaSans_600SemiBold', fontSize: 13, color: colors.textPrimary }}>{student.name}</Text>
                  <View style={{ width: '100%', height: 6, borderRadius: 999, marginTop: 6, backgroundColor: colors.creamDark, overflow: 'hidden' }}>
                    <View style={{ width: `${student.mastery}%`, height: '100%', backgroundColor: masteryColor }} />
                  </View>
                </View>
                <Text style={{ fontFamily: 'PlusJakartaSans_700Bold', fontSize: 12, color: masteryColor }}>{student.mastery}%</Text>
              </View>
            );
          })}
          {students.length === 0 && (
            <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 13, color: colors.textMuted, textAlign: 'center', paddingVertical: 20 }}>
              No students enrolled yet. Share your class code!
            </Text>
          )}
        </View>
      </ScrollView>
    </Animated.View>
  );
}

function StatCard({ icon, label, value, tint }: { icon: ReactNode; label: string; value: string; tint: string }) {
  return (
    <View style={{ flexGrow: 1, minWidth: '47%', backgroundColor: 'white', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: colors.borderLight }}>
      <View style={{ width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 8, backgroundColor: `${tint}15` }}>
        {icon}
      </View>
      <Text style={{ fontFamily: 'PlusJakartaSans_800ExtraBold', fontSize: 20, color: colors.textPrimary }}>{value}</Text>
      <Text style={{ fontFamily: 'PlusJakartaSans_400Regular', fontSize: 11, color: colors.textMuted }}>{label}</Text>
    </View>
  );
}
