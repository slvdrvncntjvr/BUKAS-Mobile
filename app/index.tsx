import { useEffect, useState, useRef } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { BookOpen, GraduationCap, ArrowRight } from 'lucide-react-native';
import { colors } from '@/lib/colors';
import { mascot, owlIntro } from '@/lib/assets';
import { useAuthStore } from '@/lib/store';

export default function Index() {
  const router = useRouter();
  const profile = useAuthStore(s => s.profile);
  const session = useAuthStore(s => s.session);
  const [showSplash, setShowSplash] = useState(true);
  const [adminTaps, setAdminTaps] = useState(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setShowSplash(false), 3000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!showSplash && session && profile) {
      if (profile.role === 'teacher' || profile.role === 'admin') {
        router.replace('/(teacher)');
      } else {
        router.replace('/(student)');
      }
    }
  }, [showSplash, session, profile, router]);

  // Secret admin access: tap mascot 5 times
  const handleMascotTap = () => {
    if (tapTimer.current) clearTimeout(tapTimer.current);
    const newTaps = adminTaps + 1;
    setAdminTaps(newTaps);
    if (newTaps >= 5) {
      setAdminTaps(0);
      router.push('/admin');
      return;
    }
    tapTimer.current = setTimeout(() => setAdminTaps(0), 2000);
  };

  if (showSplash) return <Splash />;

  if (session && profile) return null;

  return <RoleSelect onMascotTap={handleMascotTap} />;
}

function Splash() {
  const player = useVideoPlayer(owlIntro, (p) => {
    p.loop = false;
    p.muted = true;
    p.play();
  });

  return (
    <Animated.View
      exiting={FadeOut.duration(400)}
      style={{
        flex: 1,
        backgroundColor: colors.cream,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <VideoView
        player={player}
        style={{ width: 192, height: 192 }}
        contentFit="contain"
        nativeControls={false}
      />
      <Text
        style={{
          fontFamily: 'PlusJakartaSans_800ExtraBold',
          fontSize: 26,
          color: colors.textPrimary,
          marginTop: 12,
        }}
      >
        BUKÁS
      </Text>
      <Text
        style={{
          fontFamily: 'PlusJakartaSans_400Regular',
          fontSize: 12,
          color: colors.textMuted,
          marginTop: 4,
        }}
      >
        Bukas ng Talino, Bukas ng Kinabukasan
      </Text>
    </Animated.View>
  );
}

function RoleSelect({ onMascotTap }: { onMascotTap: () => void }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={{
        flex: 1,
        backgroundColor: colors.cream,
        paddingTop: insets.top + 16,
        paddingBottom: insets.bottom + 24,
        paddingHorizontal: 24,
        justifyContent: 'center',
      }}
    >
      <View style={{ alignItems: 'center', marginBottom: 36 }}>
        <Pressable onPress={onMascotTap}>
          <View
            style={{
            width: 80,
            height: 80,
            borderRadius: 18,
            overflow: 'hidden',
            marginBottom: 16,
            shadowColor: '#000',
            shadowOpacity: 0.06,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
          }}
        >
          <Image source={mascot} style={{ width: '100%', height: '100%' }} contentFit="cover" />
        </View>
        </Pressable>
        <Text
          style={{
            fontFamily: 'PlusJakartaSans_800ExtraBold',
            fontSize: 22,
            color: colors.textPrimary,
          }}
        >
          BUKÁS
        </Text>
        <Text
          style={{
            fontFamily: 'PlusJakartaSans_400Regular',
            fontSize: 12,
            color: colors.textMuted,
            marginTop: 4,
          }}
        >
          Bukas na ang kinabukasan.
        </Text>
      </View>

      <View style={{ alignItems: 'center', marginBottom: 40 }}>
        <Text
          style={{
            fontFamily: 'PlusJakartaSans_800ExtraBold',
            fontSize: 24,
            lineHeight: 30,
            color: colors.textPrimary,
            textAlign: 'center',
          }}
        >
          Learning that{' '}
          <Text style={{ color: colors.forest, fontStyle: 'italic' }}>never waits</Text> for a
          signal.
        </Text>
      </View>

      <View style={{ gap: 14, width: '100%' }}>
        <Pressable onPress={() => router.push('/login/student')}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: 18,
              borderRadius: 20,
              backgroundColor: 'white',
              borderWidth: 1,
              borderColor: colors.border,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(45, 90, 63, 0.08)',
              }}
            >
              <BookOpen size={24} color={colors.forest} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 16,
                  color: colors.textPrimary,
                }}
              >
                I'm a Student
              </Text>
              <Text
                style={{
                  fontFamily: 'PlusJakartaSans_400Regular',
                  fontSize: 12,
                  color: colors.textMuted,
                  marginTop: 2,
                }}
              >
                Learn lessons, take quizzes, track progress.
              </Text>
            </View>
            <ArrowRight size={18} color={colors.textMuted} />
          </View>
        </Pressable>

        <Pressable onPress={() => router.push('/login/teacher')}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              padding: 18,
              borderRadius: 20,
              backgroundColor: colors.forest,
            }}
          >
            <View
              style={{
                width: 48,
                height: 48,
                borderRadius: 14,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'rgba(255,255,255,0.12)',
              }}
            >
              <GraduationCap size={24} color={colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  fontFamily: 'PlusJakartaSans_700Bold',
                  fontSize: 16,
                  color: 'white',
                }}
              >
                I'm a Teacher
              </Text>
              <Text
                style={{
                  fontFamily: 'PlusJakartaSans_400Regular',
                  fontSize: 12,
                  color: 'rgba(255,255,255,0.7)',
                  marginTop: 2,
                }}
              >
                Create lessons, manage class, scan results.
              </Text>
            </View>
            <ArrowRight size={18} color="rgba(255,255,255,0.5)" />
          </View>
        </Pressable>
      </View>
    </Animated.View>
  );
}
