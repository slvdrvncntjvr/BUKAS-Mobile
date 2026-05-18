import { Tabs } from 'expo-router';
import { LayoutDashboard, Bot, BookOpen, QrCode } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { useAuthStore } from '@/lib/store';
import { View, ActivityIndicator } from 'react-native';

export default function TeacherLayout() {
  const profile = useAuthStore(s => s.profile);
  const session = useAuthStore(s => s.session);
  const loading = useAuthStore(s => s.loading);
  const initialized = useAuthStore(s => s.initialized);

  if (loading || !initialized || !session || !profile || (profile.role !== 'teacher' && profile.role !== 'admin')) {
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
          title: 'Dashboard',
          tabBarIcon: ({ color }) => <LayoutDashboard size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="gurobot"
        options={{
          title: 'Tommy',
          tabBarIcon: ({ color }) => <Bot size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="records"
        options={{
          title: 'Records',
          tabBarIcon: ({ color }) => <BookOpen size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="scan"
        options={{
          title: 'Scan',
          tabBarIcon: ({ color }) => <QrCode size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
