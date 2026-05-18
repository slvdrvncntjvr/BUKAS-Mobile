import { Tabs } from 'expo-router';
import { Home, BookOpen, QrCode } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { View, ActivityIndicator } from 'react-native';

export default function StudentLayout() {
  const profile = useAuthStore(s => s.profile);
  const session = useAuthStore(s => s.session);
  const loading = useAuthStore(s => s.loading);
  const initialized = useAuthStore(s => s.initialized);

  if (loading || !initialized) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.cream,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.forest} />
      </View>
    );
  }

  if (!session || !profile || profile.role !== 'student') {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.forest} />
      </View>
    );
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: 'white',
          borderTopColor: colors.border,
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: 'PlusJakartaSans_500Medium',
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Home size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="lessons"
        options={{
          title: 'Lessons',
          tabBarIcon: ({ color }) => <BookOpen size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="export"
        options={{
          title: 'Sync',
          tabBarIcon: ({ color }) => <QrCode size={22} color={color} />,
        }}
      />
      <Tabs.Screen name="subject/[id]" options={{ href: null }} />
      <Tabs.Screen name="lesson/[id]" options={{ href: null }} />
      <Tabs.Screen name="quiz/[id]" options={{ href: null }} />
    </Tabs>
  );
}
